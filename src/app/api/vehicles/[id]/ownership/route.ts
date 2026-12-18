import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { truckOwners, vehicleOwnerships, vehicles } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

const schema = z.object({ truckOwnerId: z.string().uuid(), effectiveDate: z.string().date() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requirePermission("fleet:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const { id } = await params;
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Select a new owner and a valid effective date." }, { status: 422 });
  try {
    const result = await getDatabase().transaction(async tx => {
      const [vehicle] = await tx.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, id)).limit(1);
      const [owner] = await tx.select({ id: truckOwners.id, personId: truckOwners.personId }).from(truckOwners)
        .where(and(eq(truckOwners.id, parsed.data.truckOwnerId), eq(truckOwners.status, "ACTIVE"))).limit(1);
      if (!vehicle || !owner) throw new Error("NOT_FOUND");
      const current = await tx.select({ id: vehicleOwnerships.id, personId: vehicleOwnerships.personId, startsAt: vehicleOwnerships.startsAt })
        .from(vehicleOwnerships).where(and(eq(vehicleOwnerships.vehicleId, id), isNull(vehicleOwnerships.endsAt)));
      if (current.some(row => row.personId === owner.personId)) throw new Error("SAME_OWNER");
      if (current.some(row => row.startsAt && parsed.data.effectiveDate <= row.startsAt)) throw new Error("INVALID_DATE");
      const [year, month, day] = parsed.data.effectiveDate.split("-").map(Number);
      const previousDay = new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
      if (current.length) await tx.update(vehicleOwnerships).set({ endsAt: previousDay })
        .where(and(eq(vehicleOwnerships.vehicleId, id), isNull(vehicleOwnerships.endsAt)));
      const [created] = await tx.insert(vehicleOwnerships).values({
        vehicleId: id, personId: owner.personId, ownershipType: "REGISTERED_OWNER",
        startsAt: parsed.data.effectiveDate
      }).returning({ id: vehicleOwnerships.id });
      return created;
    });
    return NextResponse.json({ ownership: result }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_FOUND") return NextResponse.json({ error: "Vehicle or active truck owner not found." }, { status: 404 });
    if (message === "SAME_OWNER") return NextResponse.json({ error: "This person is already the current registered owner." }, { status: 409 });
    if (message === "INVALID_DATE") return NextResponse.json({ error: "The transfer date must be later than the current ownership start date." }, { status: 422 });
    return NextResponse.json({ error: "Ownership could not be transferred." }, { status: 500 });
  }
}
