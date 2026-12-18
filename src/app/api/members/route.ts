
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import { getDatabase } from "@/db";
import { branches, memberships, people } from "@/db/schema";

const memberSchema = z.object({
  firstName: z.string().trim().min(2).max(100),
  middleName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).optional(),
  memberNumber: z.string().trim().toUpperCase().min(2).max(40),
  membershipCategory: z.string().trim().min(2).max(60).default("ORDINARY"),
  branchId: z.string().uuid().optional()
});

async function requireSession() {
  assertAuthEnvironment();
  return auth.api.getSession({ headers: await headers() });
}

export async function GET(request: Request) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const search = new URL(request.url).searchParams.get("q")?.trim();
  const db = getDatabase();
  const where = search
    ? or(
        ilike(people.firstName, "%" + search + "%"),
        ilike(people.lastName, "%" + search + "%"),
        ilike(people.phone, "%" + search + "%"),
        ilike(memberships.memberNumber, "%" + search + "%")
      )
    : undefined;

  const rows = await db.select({
    id: memberships.id,
    memberNumber: memberships.memberNumber,
    category: memberships.membershipCategory,
    status: memberships.status,
    joinedAt: memberships.joinedAt,
    firstName: people.firstName,
    middleName: people.middleName,
    lastName: people.lastName,
    phone: people.phone,
    email: people.email,
    branchName: branches.name
  }).from(memberships)
    .innerJoin(people, eq(memberships.personId, people.id))
    .leftJoin(branches, eq(memberships.branchId, branches.id))
    .where(where)
    .orderBy(desc(memberships.createdAt))
    .limit(100);

  return NextResponse.json({ members: rows });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  const parsed = memberSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({
      error: "Please check the registration details.",
      fields: parsed.error.flatten().fieldErrors
    }, { status: 422 });
  }

  const data = parsed.data;
  const db = getDatabase();

  try {
    const created = await db.transaction(async (tx) => {
      const conditions = [eq(people.phone, data.phone)];
      if (data.email) conditions.push(eq(people.email, data.email));
      const matches = await tx.select().from(people).where(or(...conditions)).limit(2);

      if (matches.length > 1) {
        return { conflict: "More than one existing person matches these contact details. Review the records first." };
      }

      let personId: string;
      if (matches.length === 1) {
        personId = matches[0].id;
        const existingMembership = await tx.select({ id: memberships.id })
          .from(memberships)
          .where(eq(memberships.personId, personId))
          .limit(1);

        if (existingMembership.length) {
          return { conflict: "This person already has a membership record." };
        }
      } else {
        const [person] = await tx.insert(people).values({
          firstName: data.firstName,
          middleName: data.middleName || null,
          lastName: data.lastName,
          phone: data.phone,
          email: data.email || null
        }).returning({ id: people.id });
        personId = person.id;
      }

      const [membership] = await tx.insert(memberships).values({
        personId,
        branchId: data.branchId || null,
        memberNumber: data.memberNumber,
        membershipCategory: data.membershipCategory,
        status: "PENDING",
        joinedAt: new Date().toISOString().slice(0, 10)
      }).returning({
        id: memberships.id,
        memberNumber: memberships.memberNumber,
        status: memberships.status
      });

      return { membership };
    });

    if ("conflict" in created) {
      return NextResponse.json({ error: created.conflict }, { status: 409 });
    }
    return NextResponse.json({ member: created.membership }, { status: 201 });
  } catch (error) {
    const databaseError = error as { code?: string; constraint?: string };
    if (databaseError.code === "23505" && databaseError.constraint === "memberships_member_number_uq") {
      return NextResponse.json({ error: "That member number is already in use." }, { status: 409 });
    }
    if (databaseError.code === "23505" && databaseError.constraint === "memberships_person_uq") {
      return NextResponse.json({ error: "This person already has a membership record." }, { status: 409 });
    }
    return NextResponse.json({ error: "The member could not be registered. Please try again." }, { status: 500 });
  }
}
