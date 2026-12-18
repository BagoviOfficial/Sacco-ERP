
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, Users } from "lucide-react";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import { getDatabase } from "@/db";
import { branches, memberships, people } from "@/db/schema";
import MemberRegistrationForm from "./member-registration-form";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  assertAuthEnvironment();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const db = getDatabase();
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
    branchName: branches.name
  }).from(memberships)
    .innerJoin(people, eq(memberships.personId, people.id))
    .leftJoin(branches, eq(memberships.branchId, branches.id))
    .orderBy(desc(memberships.createdAt))
    .limit(100);

  return (
    <main className="members-page">
      <div className="members-breadcrumb"><Link href="/dashboard"><ArrowLeft size={15}/> Dashboard</Link><span>/</span> Membership</div>
      <div className="members-title-row">
        <div><span>PEOPLE & MEMBERSHIP</span><h1>Membership management</h1><p>Register, review and maintain SACCO membership records.</p></div>
        <div className="member-total"><Users size={18}/><b>{rows.length}</b><small>Recent records</small></div>
      </div>
      <MemberRegistrationForm />
      <section className="members-table-card">
        <div className="members-table-head"><div><h2>Recent members</h2><p>Showing the latest 100 registration records.</p></div><button disabled title="Excel bulk registration is planned for the next milestone">Excel import · Coming next</button></div>
        {rows.length === 0 ? (
          <div className="members-empty"><Users size={28}/><b>No members registered yet</b><p>Use the form above to create the first membership record.</p></div>
        ) : (
          <div className="table-scroll"><table className="members-table"><thead><tr><th>Member</th><th>Member number</th><th>Phone</th><th>Branch</th><th>Category</th><th>Status</th></tr></thead><tbody>
            {rows.map((row) => <tr key={row.id}>
              <td><b>{[row.firstName,row.middleName,row.lastName].filter(Boolean).join(" ")}</b></td>
              <td>{row.memberNumber}</td><td>{row.phone || "—"}</td><td>{row.branchName || "Not assigned"}</td><td>{row.category}</td>
              <td><span className={"member-status " + row.status.toLowerCase()}>{row.status}</span></td>
            </tr>)}
          </tbody></table></div>
        )}
      </section>
    </main>
  );
}
