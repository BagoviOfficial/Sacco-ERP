import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import { complianceDocuments } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("documents:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const { id } = await params;
  const [document] = await getDatabase().select({
    storageKey: complianceDocuments.storageKey, originalFileName: complianceDocuments.originalFileName,
    mimeType: complianceDocuments.mimeType, sha256: complianceDocuments.sha256
  }).from(complianceDocuments).where(eq(complianceDocuments.id, id)).limit(1);
  if (!document || !/^[0-9a-f-]{36}$/i.test(document.storageKey)) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  try {
    const root = path.resolve(process.env.DOCUMENT_STORAGE_DIR || path.join(process.cwd(), ".private-documents"));
    const bytes = await readFile(path.join(root, document.storageKey));
    if (createHash("sha256").update(bytes).digest("hex") !== document.sha256) return NextResponse.json({ error: "Document integrity check failed. Contact an administrator." }, { status: 409 });
    const safeName = document.originalFileName.replace(/["\\\r\n]/g, "_");
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": document.mimeType,
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return NextResponse.json({ error: "The stored document is unavailable." }, { status: 404 });
  }
}
