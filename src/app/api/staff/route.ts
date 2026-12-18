import { NextResponse } from "next/server";
import { desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { authUser, branches, people, staffProfiles } from "@/db/schema";
import { requirePermission } from "@/lib/operations";

const roleSchema = z.enum(["ADMIN", "OPERATIONS", "COMPLIANCE", "FINANCE", "READ_ONLY"]);
const createSchema = z.object({
  authUserId: z.string().min(1).max(128),
  personId: z.string().uuid(),
  employeeNumber: z.string().trim().toUpperCase().min(2).max(40),
  branchId: z.union([z.string().uuid(), z.literal("")]).optional().default(""),
  jobTitle: z.string().trim().max(100).optional().default(""),
  accessRole: roleSchema
});

export async function GET() {
  const session = await requirePermission("staff:manage");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  const rows = await getDatabase().select({
    id: staffProfiles.id, authUserId: staffProfiles.authUserId, employeeNumber: staffProfiles.employeeNumber,
    accessRole: staffProfiles.accessRole, jobTitle: staffProfiles.jobTitle, status: staffProfiles.status,
    branchId: staffProfiles.branchId, firstName: people.firstName, lastName: people.lastName,
    email: authUser.email, branchName: branches.name
  }).from(staffProfiles).innerJoin(authUser, eq(staffProfiles.authUserId, authUser.id))
    .innerJoin(people, eq(staffProfiles.personId, people.id)).leftJoin(branches, eq(staffProfiles.branchId, branches.id))
    .orderBy(desc(staffProfiles.createdAt)).limit(200);
  const [users, persons, branchOptions] = await Promise.all([
    getDatabase().select({ id: authUser.id, name: authUser.name, email: authUser.email })
      .from(authUser).leftJoin(staffProfiles, eq(staffProfiles.authUserId, authUser.id))
      .where(isNull(staffProfiles.id)).orderBy(authUser.email).limit(200),
    getDatabase().select({ id: people.id, firstName: people.firstName, lastName: people.lastName, phone: people.phone })
      .from(people).orderBy(people.lastName, people.firstName).limit(500),
    getDatabase().select({ id: branches.id, code: branches.code, name: branches.name })
      .from(branches).orderBy(branches.name)
  ]);
  return NextResponse.json({ staff: rows, unassignedUsers: users, people: persons, branches: branchOptions });
}

export async function POST(request: Request) {
  const session = await requirePermission("staff:manage");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = createSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Check the staff details and assigned role.", fields: parsed.error.flatten().fieldErrors }, { status: 422 });
  const data = parsed.data;
  const db = getDatabase();
  const [user] = await db.select({ id: authUser.id, role: authUser.role }).from(authUser).where(eq(authUser.id, data.authUserId)).limit(1);
  const [person] = await db.select({ id: people.id }).from(people).where(eq(people.id, data.personId)).limit(1);
  if (!user || !person) return NextResponse.json({ error: "The selected user or person record does not exist." }, { status: 404 });
  if (user.role === "admin") return NextResponse.json({ error: "A Super Admin account cannot be assigned a staff role here." }, { status: 409 });
  if (data.branchId) {
    const [branch] = await db.select({ id: branches.id }).from(branches).where(eq(branches.id, data.branchId)).limit(1);
    if (!branch) return NextResponse.json({ error: "The selected branch does not exist." }, { status: 422 });
  }
  try {
    const [created] = await db.insert(staffProfiles).values({
      authUserId: data.authUserId, personId: data.personId, employeeNumber: data.employeeNumber,
      branchId: data.branchId || null, jobTitle: data.jobTitle || null, accessRole: data.accessRole
    }).returning({ id: staffProfiles.id, employeeNumber: staffProfiles.employeeNumber, accessRole: staffProfiles.accessRole });
    return NextResponse.json({ staff: created }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return NextResponse.json({ error: "This user, person or employee number is already linked to a staff profile." }, { status: 409 });
    return NextResponse.json({ error: "The staff profile could not be created." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await requirePermission("staff:manage");
  if (!session) return NextResponse.json({ error: "Unauthorised or insufficient permissions." }, { status: 403 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }
  const parsed = z.object({ id: z.string().uuid(), accessRole: roleSchema, status: z.enum(["ACTIVE", "SUSPENDED"]) }).safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid staff profile, role and status." }, { status: 422 });
  const [updated] = await getDatabase().update(staffProfiles).set({
    accessRole: parsed.data.accessRole, status: parsed.data.status
  }).where(eq(staffProfiles.id, parsed.data.id)).returning({ id: staffProfiles.id, accessRole: staffProfiles.accessRole, status: staffProfiles.status });
  if (!updated) return NextResponse.json({ error: "Staff profile not found." }, { status: 404 });
  return NextResponse.json({ staff: updated });
}
