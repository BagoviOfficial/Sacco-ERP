import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { people, serviceCustomers } from "@/db/schema";
import { apiError, contactSchema, requirePermission, resolvePerson } from "@/lib/operations";

const schema = contactSchema.extend({ customerNumber: z.string().trim().toUpperCase().min(2).max(40) });

export async function GET() {
  const session = await requirePermission("operations:read");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const rows = await getDatabase().select({
    id: serviceCustomers.id, customerNumber: serviceCustomers.customerNumber,
    status: serviceCustomers.status, firstName: people.firstName,
    lastName: people.lastName, phone: people.phone, email: people.email
  }).from(serviceCustomers).innerJoin(people, eq(serviceCustomers.personId, people.id))
    .orderBy(desc(serviceCustomers.createdAt)).limit(100);
  return NextResponse.json({ customers: rows });
}

export async function POST(request: Request) {
  const session = await requirePermission("operations:write");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Check the customer details.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  try {
    const customer = await getDatabase().transaction(async (tx) => {
      const personId = await resolvePerson(tx, parsed.data);
      const [record] = await tx.insert(serviceCustomers).values({ personId, customerNumber: parsed.data.customerNumber })
        .returning({ id: serviceCustomers.id, customerNumber: serviceCustomers.customerNumber, status: serviceCustomers.status });
      return record;
    });
    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) { return apiError(error, "This person is already a service customer or the customer number is already in use."); }
}
