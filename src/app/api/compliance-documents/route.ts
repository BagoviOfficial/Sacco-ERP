import { createHash, randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { complianceDocuments, complianceRecords, vehicles } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const kinds = ["KENHA_PERMIT", "VEHICLE_INSPECTION", "COMMERCIAL_INSURANCE"] as const;
const storageRoot = () => path.resolve(process.env.DOCUMENT_STORAGE_DIR || path.join(process.cwd(), ".private-documents"));

function validFile(bytes: Buffer, mime: string) {
  if (mime === "application/pdf") return bytes.subarray(0, 5).toString() === "%PDF-";
  if (mime === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (mime === "image/webp") return bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
  return false;
}

export async function GET() {
  const session = await requirePermission("documents:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const rows = await getDatabase().select({
    id: complianceDocuments.id, vehicleId: complianceDocuments.vehicleId,
    complianceRecordId: complianceDocuments.complianceRecordId,
    registrationNumber: vehicles.registrationNumber, documentKind: complianceDocuments.documentKind,
    originalFileName: complianceDocuments.originalFileName, mimeType: complianceDocuments.mimeType,
    fileSizeBytes: complianceDocuments.fileSizeBytes, sha256: complianceDocuments.sha256,
    createdAt: complianceDocuments.createdAt
  }).from(complianceDocuments).innerJoin(vehicles, eq(complianceDocuments.vehicleId, vehicles.id))
    .orderBy(desc(complianceDocuments.createdAt)).limit(300);
  return NextResponse.json({ documents: rows });
}

export async function POST(request: Request) {
  const session = await requirePermission("documents:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Invalid multipart upload." }, { status: 400 }); }
  const file = form.get("file");
  const parsed = z.object({
    vehicleId: z.string().uuid(),
    documentKind: z.enum(kinds),
    complianceRecordId: z.union([z.string().uuid(), z.literal("")]).optional().default("")
  }).safeParse({
    vehicleId: form.get("vehicleId"),
    documentKind: form.get("documentKind"),
    complianceRecordId: form.get("complianceRecordId") || ""
  });
  if (!parsed.success || !(file instanceof File)) return NextResponse.json({ error: "Select a vehicle, document type and file." }, { status: 422 });
  if (file.size < 1 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File must be between 1 byte and 10 MB." }, { status: 413 });
  const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) return NextResponse.json({ error: "Only PDF, JPEG, PNG and WebP documents are accepted." }, { status: 415 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!validFile(bytes, file.type)) return NextResponse.json({ error: "The file content does not match its declared file type." }, { status: 415 });

  const db = getDatabase();
  const [vehicle] = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, parsed.data.vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  if (parsed.data.complianceRecordId) {
    const [record] = await db.select({ id: complianceRecords.id }).from(complianceRecords)
      .where(and(eq(complianceRecords.id, parsed.data.complianceRecordId), eq(complianceRecords.vehicleId, parsed.data.vehicleId), eq(complianceRecords.kind, parsed.data.documentKind))).limit(1);
    if (!record) return NextResponse.json({ error: "The selected compliance record does not match this vehicle and document type." }, { status: 409 });
  }

  const storageKey = randomUUID();
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 255) || "document";
  const destination = path.join(storageRoot(), storageKey);
  try {
    await mkdir(storageRoot(), { recursive: true, mode: 0o700 });
    await writeFile(destination, bytes, { flag: "wx", mode: 0o600 });
    const [document] = await db.insert(complianceDocuments).values({
      vehicleId: parsed.data.vehicleId, complianceRecordId: parsed.data.complianceRecordId || null,
      documentKind: parsed.data.documentKind, originalFileName: safeName,
      mimeType: file.type, fileSizeBytes: bytes.length, storageKey, sha256
    }).returning({ id: complianceDocuments.id, originalFileName: complianceDocuments.originalFileName });
    return NextResponse.json({ document }, { status: 201 });
  } catch {
    await rm(destination, { force: true }).catch(() => undefined);
    return NextResponse.json({ error: "The document could not be stored. Check the configured persistent document directory." }, { status: 500 });
  }
}
