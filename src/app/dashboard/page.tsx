import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, assertAuthEnvironment } from "@/lib/auth";
import DashboardClient from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  assertAuthEnvironment();
  const session = await auth.api.getSession({
    headers: await headers()
  });

  if (!session) {
    redirect("/sign-in");
  }

  return <DashboardClient />;
}
