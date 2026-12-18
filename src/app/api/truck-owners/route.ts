import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { people, truckOwners } from "@/db/schema";
import { apiError, contactSchema, requirePermission, resolvePerson } from "@/lib/operations";

const schema = contactSchema.extend({
  ownerNumber: z.string().trim().toUpperCase().min(2).max(40),
  ownerType: z.enum(["INDIVIDUAL", "SOLE_PROPRIETOR"]).default("INDIVIDUAL")
});

export async function GET() {
  const session = await requirePermission("operations:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const rows = await getDatabase().select({
    id: truckOwners.id, ownerNumber: truckOwners.ownerNumber, ownerType: truckOwners.ownerType,
    status: truckOwners.status, firstName: people.firstName, lastName: people.lastName,
    phone: people.phone, email: people.email
  }).from(truckOwners).innerJoin(people, eq(truckOwners.personId, people.id))
    .orderBy(desc(truckOwners.createdAt)).limit(100);
  return NextResponse.json({ owners: rows });
}

export async function POST(request: Request) {
  const session = await requirePermission("operations:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Check the truck-owner details.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  try {
    const owner = await getDatabase().transaction(async (tx) => {
      const personId = await resolvePerson(tx, parsed.data);
      const [record] = await tx.insert(truckOwners).values({
        personId, ownerNumber: parsed.data.ownerNumber, ownerType: parsed.data.ownerType
      }).returning({ id: truckOwners.id, ownerNumber: truckOwners.ownerNumber, status: truckOwners.status });
      return record;
    });
    return NextResponse.json({ owner }, { status: 201 });
  } catch (error) { return apiError(error, "This person is already registered as a truck owner or the owner number is already in use."); }
}
