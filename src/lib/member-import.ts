import { z } from "zod";

export const MEMBER_IMPORT_HEADERS = [
  "First name", "Middle name", "Last name", "Phone number",
  "Email address", "Member number", "Membership category", "Branch code"
] as const;

export const memberImportRowSchema = z.object({
  firstName: z.string().trim().min(2).max(100),
  middleName: z.string().trim().max(100).optional().default(""),
  lastName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).default(""),
  memberNumber: z.string().trim().toUpperCase().min(2).max(40),
  membershipCategory: z.string().trim().toUpperCase().min(2).max(60).default("ORDINARY"),
  branchCode: z.string().trim().toUpperCase().max(30).default("")
});

export type MemberImportRow = z.infer<typeof memberImportRowSchema>;
export type MemberImportPreviewRow = { rowNumber: number; data: MemberImportRow | null; errors: string[] };

export function cellToText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

export function parseMemberImportRow(values: unknown[], rowNumber: number): MemberImportPreviewRow {
  const raw = {
    firstName: cellToText(values[0]), middleName: cellToText(values[1]),
    lastName: cellToText(values[2]), phone: cellToText(values[3]),
    email: cellToText(values[4]), memberNumber: cellToText(values[5]),
    membershipCategory: cellToText(values[6]) || "ORDINARY", branchCode: cellToText(values[7])
  };
  const parsed = memberImportRowSchema.safeParse(raw);
  if (!parsed.success) return {
    rowNumber, data: null,
    errors: parsed.error.issues.map((issue) => `${issue.path.join(".") || "row"}: ${issue.message}`)
  };
  return { rowNumber, data: parsed.data, errors: [] };
}

export function findDuplicateRows(rows: MemberImportPreviewRow[]): MemberImportPreviewRow[] {
  const memberNumbers = new Map<string, number>();
  const phones = new Map<string, number>();
  const emails = new Map<string, number>();
  return rows.map((row) => {
    if (!row.data) return row;
    const errors = [...row.errors];
    const checks: Array<[Map<string, number>, string, string]> = [
      [memberNumbers, row.data.memberNumber, "member number"],
      [phones, row.data.phone, "phone number"],
      ...(row.data.email ? [[emails, row.data.email.toLowerCase(), "email address"] as [Map<string, number>, string, string]] : [])
    ];
    for (const [seen, value, label] of checks) {
      const previous = seen.get(value);
      if (previous !== undefined) errors.push(`Duplicate ${label}; it also appears on row ${previous}.`);
      else seen.set(value, row.rowNumber);
    }
    return { ...row, errors };
  });
}
