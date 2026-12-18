import { NextResponse } from "next/server";
import { headers } from "next/headers";
import writeExcelFile from "write-excel-file/node";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import { MEMBER_IMPORT_HEADERS } from "@/lib/member-import";

export const runtime = "nodejs";

export async function GET() {
  assertAuthEnvironment();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const workbook = await writeExcelFile([
    { sheet: "Members", data: [MEMBER_IMPORT_HEADERS.map((header) => ({ value: header, type: String }))] },
    { sheet: "Instructions", data: [
      ["SACCO ERP — Member import template"],
      ["Complete one member per row on the Members sheet."],
      ["Do not rename, remove or reorder the column headings."],
      ["First name, Last name, Phone number and Member number are required."],
      ["Middle name, Email address and Branch code are optional."],
      ["Membership category defaults to ORDINARY when left blank."],
      ["Use an existing branch code exactly as configured by the SACCO."],
      ["Keep phone numbers as text so leading zeroes and +country codes are preserved."],
      ["Do not include formulas, macros, identity documents or passwords."],
      ["Maximum upload: 5 MB and 500 member rows."],
      ["The upload is checked first. Nothing is saved until you confirm the complete valid preview."]
    ]}
  ]).toBuffer();

  return new Response(new Uint8Array(workbook), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="sacco-member-import-template.xlsx"',
      "Cache-Control": "private, no-store"
    }
  });
}
