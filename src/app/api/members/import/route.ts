import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { inArray, or } from "drizzle-orm";
import { readSheet } from "read-excel-file/node";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import { getDatabase } from "@/db";
import { branches, memberships, people } from "@/db/schema";
import {
  cellToText, findDuplicateRows, MEMBER_IMPORT_HEADERS, memberImportRowSchema,
  parseMemberImportRow, type MemberImportPreviewRow, type MemberImportRow
} from "@/lib/member-import";

export const runtime = "nodejs";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 500;

async function requireSession() {
  assertAuthEnvironment();
  return auth.api.getSession({ headers: await headers() });
}

async function checkDatabaseConflicts(rows: MemberImportPreviewRow[]) {
  const validRows = rows.filter((row): row is MemberImportPreviewRow & { data: MemberImportRow } => Boolean(row.data));
  if (!validRows.length) return rows;
  const db = getDatabase();
  const phones = [...new Set(validRows.map((row) => row.data.phone))];
  const emails = [...new Set(validRows.map((row) => row.data.email).filter(Boolean))];
  const branchCodesToCheck = [...new Set(validRows.map((row) => row.data.branchCode).filter(Boolean))];
  const memberNumbers = [...new Set(validRows.map((row) => row.data.memberNumber))];
  const contactCondition = or(inArray(people.phone, phones), ...(emails.length ? [inArray(people.email, emails)] : []));
  const [existingPeople, existingBranches, existingMemberNumbers] = await Promise.all([
    db.select({ id: people.id, phone: people.phone, email: people.email }).from(people).where(contactCondition),
    branchCodesToCheck.length
      ? db.select({ id: branches.id, code: branches.code }).from(branches).where(inArray(branches.code, branchCodesToCheck))
      : Promise.resolve([]),
    db.select({ memberNumber: memberships.memberNumber }).from(memberships).where(inArray(memberships.memberNumber, memberNumbers))
  ]);
  const existingMemberNumberSet = new Set(existingMemberNumbers.map((membership) => membership.memberNumber));
  const existingIds = existingPeople.map((person) => person.id);
  const existingMemberships = existingIds.length
    ? await db.select({ personId: memberships.personId }).from(memberships).where(inArray(memberships.personId, existingIds))
    : [];
  const memberPersonIds = new Set(existingMemberships.map((membership) => membership.personId));
  const branchCodes = new Set(existingBranches.map((branch) => branch.code.toUpperCase()));

  return rows.map((row) => {
    if (!row.data) return row;
    const errors = [...row.errors];
    if (existingMemberNumberSet.has(row.data.memberNumber)) errors.push("This member number is already in use.");
    if (row.data.branchCode && !branchCodes.has(row.data.branchCode)) errors.push(`Branch code "${row.data.branchCode}" was not found.`);
    const matches = existingPeople.filter((person) =>
      person.phone === row.data?.phone ||
      (Boolean(row.data?.email) && person.email?.toLowerCase() === row.data.email.toLowerCase())
    );
    if (matches.length > 1) errors.push("Contact details match more than one existing person. Review the records first.");
    if (matches.some((person) => memberPersonIds.has(person.id))) errors.push("This person already has a membership record.");
    return { ...row, errors };
  });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  if ((request.headers.get("content-type") || "").includes("multipart/form-data")) {
    let form: FormData;
    try { form = await request.formData(); }
    catch { return NextResponse.json({ error: "The upload could not be read." }, { status: 400 }); }
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an Excel workbook first." }, { status: 400 });
    if (!file.name.toLowerCase().endsWith(".xlsx")) return NextResponse.json({ error: "Only .xlsx workbooks are supported." }, { status: 415 });
    if (file.size === 0 || file.size > MAX_FILE_BYTES) return NextResponse.json({ error: "The workbook must be between 1 byte and 5 MB." }, { status: 413 });

    try {
      const workbookRows = await readSheet(Buffer.from(await file.arrayBuffer()), { sheet: "Members" });
      if (!workbookRows.length) return NextResponse.json({ error: "The Members worksheet is empty." }, { status: 422 });
      const receivedHeaders = workbookRows[0].map(cellToText);
      if (receivedHeaders.length !== MEMBER_IMPORT_HEADERS.length ||
          MEMBER_IMPORT_HEADERS.some((header, index) => receivedHeaders[index] !== header)) {
        return NextResponse.json({ error: "The column headings do not match the SACCO ERP template. Download a fresh template and do not change its headings or order." }, { status: 422 });
      }
      const dataRows = workbookRows.slice(1).filter((row) => row.some((cell) => cellToText(cell) !== ""));
      if (!dataRows.length) return NextResponse.json({ error: "No member rows were found below the headings." }, { status: 422 });
      if (dataRows.length > MAX_ROWS) return NextResponse.json({ error: `A maximum of ${MAX_ROWS} member rows can be imported at once.` }, { status: 413 });
      const checked = await checkDatabaseConflicts(findDuplicateRows(dataRows.map((row, index) => parseMemberImportRow(row, index + 2))));
      const valid = checked.filter((row) => row.data && row.errors.length === 0).length;
      return NextResponse.json({
        rows: checked, total: checked.length, valid, invalid: checked.length - valid,
        canCommit: valid === checked.length
      });
    } catch {
      return NextResponse.json({ error: "The workbook is invalid or could not be parsed. Use the latest .xlsx template." }, { status: 422 });
    }
  }

  let payload: unknown;
  try { payload = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid confirmation request." }, { status: 400 }); }
  const parsed = memberImportRowSchema.array().min(1).max(MAX_ROWS).safeParse((payload as { rows?: unknown })?.rows);
  if (!parsed.success) return NextResponse.json({ error: "The import data is invalid. Upload the workbook again." }, { status: 422 });
  const rows = parsed.data as MemberImportRow[];
  const duplicateCheck = findDuplicateRows(rows.map((data, index) => ({ rowNumber: index + 2, data, errors: [] })));
  if (duplicateCheck.some((row) => row.errors.length)) {
    return NextResponse.json({ error: "Duplicate member numbers or contact details were found. Correct the workbook and upload it again." }, { status: 409 });
  }

  const db = getDatabase();
  try {
    const created = await db.transaction(async (tx) => {
      const phones = [...new Set(rows.map((row) => row.phone))];
      const emails = [...new Set(rows.map((row) => row.email).filter(Boolean))];
      const contactCondition = or(inArray(people.phone, phones), ...(emails.length ? [inArray(people.email, emails)] : []));
      const existingPeople = await tx.select({ id: people.id, phone: people.phone, email: people.email }).from(people).where(contactCondition);
      const existingIds = existingPeople.map((person) => person.id);
      const existingMemberships = existingIds.length
        ? await tx.select({ personId: memberships.personId }).from(memberships).where(inArray(memberships.personId, existingIds))
        : [];
      const memberPersonIds = new Set(existingMemberships.map((membership) => membership.personId));
      const memberNumbers = [...new Set(rows.map((row) => row.memberNumber))];
      const existingMemberNumbers = await tx.select({ memberNumber: memberships.memberNumber })
        .from(memberships).where(inArray(memberships.memberNumber, memberNumbers));
      if (existingMemberNumbers.length) throw new Error("A member number in this import is already in use.");
      const branchCodes = [...new Set(rows.map((row) => row.branchCode).filter(Boolean))];
      const foundBranches = branchCodes.length
        ? await tx.select({ id: branches.id, code: branches.code }).from(branches).where(inArray(branches.code, branchCodes))
        : [];
      const branchByCode = new Map(foundBranches.map((branch) => [branch.code.toUpperCase(), branch.id]));

      for (const row of rows) {
        if (row.branchCode && !branchByCode.has(row.branchCode)) throw new Error(`Unknown branch code: ${row.branchCode}`);
        const matches = existingPeople.filter((person) =>
          person.phone === row.phone || (Boolean(row.email) && person.email?.toLowerCase() === row.email.toLowerCase())
        );
        if (matches.length > 1) throw new Error("An import contact matches multiple existing people.");
        if (matches.some((person) => memberPersonIds.has(person.id))) throw new Error("A person in this import already has a membership.");
      }

      const result: Array<{ memberNumber: string; status: string }> = [];
      for (const row of rows) {
        const matches = existingPeople.filter((person) =>
          person.phone === row.phone || (Boolean(row.email) && person.email?.toLowerCase() === row.email.toLowerCase())
        );
        let personId = matches[0]?.id;
        if (!personId) {
          const [person] = await tx.insert(people).values({
            firstName: row.firstName, middleName: row.middleName || null,
            lastName: row.lastName, phone: row.phone, email: row.email || null
          }).returning({ id: people.id });
          personId = person.id;
        }
        const [membership] = await tx.insert(memberships).values({
          personId, branchId: row.branchCode ? branchByCode.get(row.branchCode) ?? null : null,
          memberNumber: row.memberNumber, membershipCategory: row.membershipCategory,
          status: "PENDING", joinedAt: new Date().toISOString().slice(0, 10)
        }).returning({ memberNumber: memberships.memberNumber, status: memberships.status });
        result.push(membership);
      }
      return result;
    });
    return NextResponse.json({ imported: created.length, members: created }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Unknown branch code") || message.includes("member number in this import")) return NextResponse.json({ error: message }, { status: 409 });
    const databaseError = error as { code?: string };
    if (databaseError.code === "23505") return NextResponse.json({ error: "A member number or person record changed while this import was being confirmed. Upload the workbook again to refresh validation." }, { status: 409 });
    return NextResponse.json({ error: "The import was not saved. No members were added; review the workbook and try again." }, { status: 409 });
  }
}
