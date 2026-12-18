import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { complianceRecords, vehicles } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

const schema = z.object({
  vehicleId: z.string().uuid(),
  kind: z.enum(["KENHA_PERMIT", "VEHICLE_INSPECTION", "COMMERCIAL_INSURANCE"]),
  referenceNumber: z.string().trim().max(120).optional().default(""),
  issuer: z.string().trim().max(180).optional().default(""),
  issueDate: z.string().date().optional().or(z.literal("")),
  effectiveDate: z.string().date().optional().or(z.literal("")),
  expiryDate: z.string().date().optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().default("")
}).refine((data) => !data.effectiveDate || !data.expiryDate || data.expiryDate >= data.effectiveDate, {
  message: "Expiry date cannot be earlier than the effective date.", path: ["expiryDate"]
});

export async function GET() {
  const session = await requirePermission("compliance:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const rows = await getDatabase().select({
    id: complianceRecords.id, vehicleId: complianceRecords.vehicleId,
    registrationNumber: vehicles.registrationNumber, kind: complianceRecords.kind,
    referenceNumber: complianceRecords.referenceNumber, issuer: complianceRecords.issuer,
    issueDate: complianceRecords.issueDate, effectiveDate: complianceRecords.effectiveDate,
    expiryDate: complianceRecords.expiryDate, reviewStatus: complianceRecords.reviewStatus,
    notes: complianceRecords.notes
  }).from(complianceRecords).innerJoin(vehicles, eq(complianceRecords.vehicleId, vehicles.id))
    .orderBy(desc(complianceRecords.createdAt)).limit(300);
  return NextResponse.json({ records: rows });
}

export async function POST(request: Request) {
  const session = await requirePermission("compliance:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Check the compliance record details.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  const [vehicle] = await getDatabase().select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, parsed.data.vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "The selected vehicle could not be found." }, { status: 404 });
  const [record] = await getDatabase().insert(complianceRecords).values({
    vehicleId: parsed.data.vehicleId, kind: parsed.data.kind,
    referenceNumber: parsed.data.referenceNumber || null, issuer: parsed.data.issuer || null,
    issueDate: parsed.data.issueDate || null, effectiveDate: parsed.data.effectiveDate || null,
    expiryDate: parsed.data.expiryDate || null, notes: parsed.data.notes || null
  }).returning({ id: complianceRecords.id, kind: complianceRecords.kind, reviewStatus: complianceRecords.reviewStatus });
  return NextResponse.json({ record }, { status: 201 });
}
