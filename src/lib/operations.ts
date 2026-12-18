import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import { getDatabase } from "@/db";
import { authUser, people, staffProfiles } from "@/db/schema";

export type AccessPermission =
  | "dashboard:read" | "membership:read" | "membership:write"
  | "operations:read" | "operations:write" | "fleet:read" | "fleet:write"
  | "compliance:read" | "compliance:write" | "documents:read" | "documents:write"
  | "finance:read" | "finance:write" | "reports:read" | "staff:manage" | "settings:manage";

const ROLE_PERMISSIONS: Record<string, AccessPermission[]> = {
  SUPER_ADMIN: ["dashboard:read","membership:read","membership:write","operations:read","operations:write","fleet:read","fleet:write","compliance:read","compliance:write","documents:read","documents:write","finance:read","finance:write","reports:read","staff:manage","settings:manage"],
  ADMIN: ["dashboard:read","membership:read","membership:write","operations:read","operations:write","fleet:read","fleet:write","compliance:read","compliance:write","documents:read","documents:write","finance:read","finance:write","reports:read"],
  OPERATIONS: ["dashboard:read","membership:read","membership:write","operations:read","operations:write","fleet:read","fleet:write","reports:read"],
  COMPLIANCE: ["dashboard:read","fleet:read","compliance:read","compliance:write","documents:read","documents:write","reports:read"],
  FINANCE: ["dashboard:read","membership:read","finance:read","finance:write","reports:read"],
  READ_ONLY: ["dashboard:read","membership:read","operations:read","fleet:read","compliance:read","documents:read","finance:read","reports:read"]
};

export async function getAccessContext() {
  assertAuthEnvironment();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { session: null, role: null as string | null };
  const [account] = await getDatabase().select({
    authRole: authUser.role, staffRole: staffProfiles.accessRole, staffStatus: staffProfiles.status
  }).from(authUser).leftJoin(staffProfiles, eq(staffProfiles.authUserId, authUser.id))
    .where(eq(authUser.id, session.user.id)).limit(1);
  if (account?.authRole === "admin") return { session, role: "SUPER_ADMIN" };
  if (!account || account.staffStatus !== "ACTIVE" || !account.staffRole) return { session, role: null };
  return { session, role: account.staffRole };
}

export async function requirePermission(permission: AccessPermission) {
  const context = await getAccessContext();
  if (!context.session || !context.role) return null;
  return ROLE_PERMISSIONS[context.role]?.includes(permission) ? context.session : null;
}

export async function requireOperationsSession() {
  return requirePermission("operations:read");
}

export const contactSchema = z.object({
  firstName: z.string().trim().min(2).max(100),
  middleName: z.string().trim().max(100).optional().default(""),
  lastName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).optional().default("")
});

type DatabaseTransaction = Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0];

export async function resolvePerson(tx: DatabaseTransaction, data: z.infer<typeof contactSchema>) {
  const conditions = [eq(people.phone, data.phone)];
  if (data.email) conditions.push(eq(people.email, data.email));
  const matches = await tx.select({ id: people.id }).from(people).where(or(...conditions)).limit(2);
  if (matches.length > 1) throw new Error("AMBIGUOUS_PERSON");
  if (matches.length === 1) return matches[0].id;
  const [created] = await tx.insert(people).values({
    firstName: data.firstName, middleName: data.middleName || null,
    lastName: data.lastName, phone: data.phone, email: data.email || null
  }).returning({ id: people.id });
  return created.id;
}

export function apiError(error: unknown, duplicateMessage: string) {
  const message = error instanceof Error ? error.message : "";
  if (message === "AMBIGUOUS_PERSON") return NextResponse.json({ error: "These contact details match multiple existing people. Review the records before proceeding." }, { status: 409 });
  const databaseError = error as { code?: string };
  if (databaseError.code === "23505") return NextResponse.json({ error: duplicateMessage }, { status: 409 });
  return NextResponse.json({ error: "The record could not be saved. Please review the details and try again." }, { status: 500 });
}
