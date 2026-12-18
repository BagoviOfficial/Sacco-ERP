import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { branches, parcelStoreOwners, parcelStores, people } from "@/db/schema";
import { apiError, contactSchema, requirePermission, resolvePerson } from "@/lib/operations";

const schema = z.object({
  storeCode: z.string().trim().toUpperCase().min(2).max(40),
  name: z.string().trim().min(2).max(180),
  address: z.string().trim().max(500).optional().default(""),
  phone: z.string().trim().min(7).max(30),
  branchId: z.union([z.string().uuid(), z.literal("")]).optional().default(""),
  owner: contactSchema
});

export async function GET() {
  const session = await requirePermission("operations:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const rows = await getDatabase().select({
    id: parcelStores.id, storeCode: parcelStores.storeCode, name: parcelStores.name,
    address: parcelStores.address, phone: parcelStores.phone, status: parcelStores.status,
    branchName: branches.name, ownerFirstName: people.firstName, ownerLastName: people.lastName
  }).from(parcelStores).leftJoin(branches, eq(parcelStores.branchId, branches.id))
    .leftJoin(parcelStoreOwners, eq(parcelStoreOwners.storeId, parcelStores.id))
    .leftJoin(people, eq(parcelStoreOwners.personId, people.id))
    .orderBy(desc(parcelStores.createdAt)).limit(100);
  return NextResponse.json({ stores: rows });
}

export async function POST(request: Request) {
  const session = await requirePermission("operations:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Check the parcel-store details and owner contact information.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  try {
    const store = await getDatabase().transaction(async (tx) => {
      if (parsed.data.branchId) {
        const [branch] = await tx.select({ id: branches.id }).from(branches).where(eq(branches.id, parsed.data.branchId)).limit(1);
        if (!branch) throw new Error("UNKNOWN_BRANCH");
      }
      const personId = await resolvePerson(tx, parsed.data.owner);
      const [record] = await tx.insert(parcelStores).values({
        storeCode: parsed.data.storeCode, name: parsed.data.name,
        address: parsed.data.address || null, phone: parsed.data.phone,
        branchId: parsed.data.branchId || null
      }).returning({ id: parcelStores.id, storeCode: parcelStores.storeCode, name: parcelStores.name, status: parcelStores.status });
      await tx.insert(parcelStoreOwners).values({ storeId: record.id, personId, ownershipRole: "OWNER" });
      return record;
    });
    return NextResponse.json({ store }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNKNOWN_BRANCH") return NextResponse.json({ error: "The selected branch does not exist." }, { status: 422 });
    return apiError(error, "The store code is already in use or the owner relationship conflicts with an existing record.");
  }
}
