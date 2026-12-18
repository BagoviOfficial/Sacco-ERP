import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/operations";
import DashboardClient from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requirePermission("dashboard:read");

  if (!session) {
    redirect("/dashboard/access-denied");
  }

  return <DashboardClient />;
}
