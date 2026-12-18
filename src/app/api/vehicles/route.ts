import { NextResponse } from "next/server";
import { desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { people, truckOwners, vehicleOwnerships, vehicles } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

const schema = z.object({
  registrationNumber: z.string().trim().min(3).max(20),
  make: z.string().trim().max(100).optional().default(""),
  model: z.string().trim().max(100).optional().default(""),
  vehicleClass: z.string().trim().max(80).optional().default(""),
  bodyType: z.string().trim().max(80).optional().default(""),
  status: z.enum(["ACTIVE", "INACTIVE", "SOLD", "UNDER_REPAIR"]).default("ACTIVE"),
  truckOwnerId: z.string().uuid()
});

export async function GET() {
  const session = await requirePermission("fleet:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const db = getDatabase();
  const rows = await db.select({
    id: vehicles.id, registrationNumber: vehicles.registrationNumber,
    make: vehicles.make, model: vehicles.model, vehicleClass: vehicles.vehicleClass,
    bodyType: vehicles.bodyType, status: vehicles.status,
    ownerId: truckOwners.id, ownerNumber: truckOwners.ownerNumber,
    ownerFirstName: people.firstName, ownerLastName: people.lastName,
    ownerPhone: people.phone
  }).from(vehicles)
    .leftJoin(vehicleOwnerships, eq(vehicleOwnerships.vehicleId, vehicles.id))
    .leftJoin(people, eq(vehicleOwnerships.personId, people.id))
    .leftJoin(truckOwners, eq(truckOwners.personId, people.id))
    .where(isNull(vehicleOwnerships.endsAt))
    .orderBy(desc(vehicles.createdAt)).limit(200);
  return NextResponse.json({ vehicles: rows });
}

export async function POST(request: Request) {
  const session = await requirePermission("fleet:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Check the vehicle details and select a registered truck owner.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });

  const registrationNumber = parsed.data.registrationNumber.toUpperCase().replace(/[\s-]+/g, "");
  try {
    const result = await getDatabase().transaction(async (tx) => {
      const [owner] = await tx.select({ id: truckOwners.id, personId: truckOwners.personId })
        .from(truckOwners).where(eq(truckOwners.id, parsed.data.truckOwnerId)).limit(1);
      if (!owner) throw new Error("OWNER_NOT_FOUND");
      const [vehicle] = await tx.insert(vehicles).values({
        registrationNumber: parsed.data.registrationNumber.toUpperCase(),
        registrationNumberNormalized: registrationNumber,
        make: parsed.data.make || null, model: parsed.data.model || null,
        vehicleClass: parsed.data.vehicleClass || null, bodyType: parsed.data.bodyType || null,
        status: parsed.data.status
      }).returning({ id: vehicles.id, registrationNumber: vehicles.registrationNumber, status: vehicles.status });
      await tx.insert(vehicleOwnerships).values({
        vehicleId: vehicle.id, personId: owner.personId, ownershipType: "REGISTERED_OWNER",
        startsAt: new Date().toISOString().slice(0, 10)
      });
      return vehicle;
    });
    return NextResponse.json({ vehicle: result }, { status: 201 });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (error instanceof Error && error.message === "OWNER_NOT_FOUND") return NextResponse.json({ error: "The selected truck owner could not be found." }, { status: 404 });
    if (code === "23505") return NextResponse.json({ error: "A vehicle with this registration number is already recorded." }, { status: 409 });
    return NextResponse.json({ error: "The vehicle could not be registered. Please try again." }, { status: 500 });
  }
}
