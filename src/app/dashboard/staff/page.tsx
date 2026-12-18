import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/operations";
import StaffWorkspace from "./staff-workspace";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await requirePermission("staff:manage");
  if (!session) redirect("/dashboard/access-denied");
  return <main className="members-page"><StaffWorkspace /></main>;
}
