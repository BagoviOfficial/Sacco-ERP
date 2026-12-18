import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { complianceDocuments, ocrExtractions, vehicles } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

const schema = z.object({ id: z.string().uuid(), status: z.enum(["CONFIRMED", "DISCARDED"]) });

export async function GET() {
  const session = await requirePermission("documents:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const rows = await getDatabase().select({
    id: ocrExtractions.id, documentId: ocrExtractions.documentId,
    registrationNumber: vehicles.registrationNumber, documentKind: complianceDocuments.documentKind,
    originalFileName: complianceDocuments.originalFileName, extractedText: ocrExtractions.extractedText,
    extractedFields: ocrExtractions.extractedFields, status: ocrExtractions.status,
    createdAt: ocrExtractions.createdAt
  }).from(ocrExtractions).innerJoin(complianceDocuments, eq(ocrExtractions.documentId, complianceDocuments.id))
    .innerJoin(vehicles, eq(complianceDocuments.vehicleId, vehicles.id))
    .orderBy(desc(ocrExtractions.createdAt)).limit(200);
  return NextResponse.json({ extractions: rows });
}

export async function POST(request: Request) {
  const session = await requirePermission("documents:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Select an OCR draft and a review decision." }, { status: 422 });
  const [updated] = await getDatabase().update(ocrExtractions).set({
    status: parsed.data.status, reviewedAt: new Date()
  }).where(and(eq(ocrExtractions.id, parsed.data.id), eq(ocrExtractions.status, "PENDING_REVIEW"))).returning({ id: ocrExtractions.id, status: ocrExtractions.status });
  if (!updated) return NextResponse.json({ error: "OCR draft not found." }, { status: 404 });
  return NextResponse.json({ extraction: updated });
}
