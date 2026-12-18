import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { complianceDocuments, ocrExtractions } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

const schema = z.object({ extractedText: z.string().trim().min(5).max(30000) });

function extractFields(text: string): Record<string, string | null> {
  const registration = text.match(/\bK[A-Z]{2}\s?\d{3}[A-Z]\b/i)?.[0]?.toUpperCase().replace(/\s/g, "") ?? null;
  const reference = text.match(/(?:policy|certificate|permit|reference)\s*(?:no\.?|number|#)?\s*[:\-]?\s*([A-Z0-9\/-]{4,30})/i)?.[1] ?? null;
  const isoDate = text.match(/\b20\d{2}-\d{2}-\d{2}\b/)?.[0] ?? null;
  const localDate = text.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](20\d{2})\b/);
  const normalisedLocal = localDate ? `${localDate[3]}-${localDate[2].padStart(2,"0")}-${localDate[1].padStart(2,"0")}` : null;
  const dates = [...text.matchAll(/\b(?:0?[1-9]|[12]\d|3[01])[\/-](?:0?[1-9]|1[0-2])[\/-]20\d{2}\b/g)].map(m => m[0]);
  return {
    registrationNumber: registration,
    referenceNumber: reference,
    firstDetectedDate: isoDate || normalisedLocal || dates[0] || null,
    additionalDates: dates.slice(1, 4).join(", ") || null
  };
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("documents:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const { id } = await params;
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "OCR text is missing or too long." }, { status: 422 });
  const [document] = await getDatabase().select({ id: complianceDocuments.id }).from(complianceDocuments)
    .where(eq(complianceDocuments.id, id)).limit(1);
  if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  const [extraction] = await getDatabase().insert(ocrExtractions).values({
    documentId: id, engine: "tesseract.js-browser", engineVersion: "7.0.0",
    extractedText: parsed.data.extractedText, extractedFields: extractFields(parsed.data.extractedText),
    status: "PENDING_REVIEW"
  }).returning({ id: ocrExtractions.id, status: ocrExtractions.status, extractedFields: ocrExtractions.extractedFields });
  return NextResponse.json({ extraction }, { status: 201 });
}
