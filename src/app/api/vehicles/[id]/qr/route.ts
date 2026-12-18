import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import { vehicles } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("fleet:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const { id } = await params;
  const token = randomBytes(32).toString("hex");
  const hash = createHash("sha256").update(token).digest("hex");
  const [vehicle] = await getDatabase().update(vehicles).set({
    qrTokenHash: hash, qrTokenIssuedAt: new Date()
  }).where(eq(vehicles.id, id)).returning({ id: vehicles.id });
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  const origin = process.env.BETTER_AUTH_URL || new URL(request.url).origin;
  return NextResponse.json({ verifyUrl: new URL(`/verify/vehicle/${token}`, origin).toString() });
}
