import Link from "next/link";

export default function AccessDeniedPage() {
  return <main className="members-page"><section className="members-table-card">
    <h1>Access not assigned</h1>
    <p>Your account is signed in, but it does not have an active SACCO staff profile or the required permission.</p>
    <p>Please contact a Super Admin to assign or restore your access.</p>
    <Link href="/sign-in">Return to sign in</Link>
  </section></main>;
}
