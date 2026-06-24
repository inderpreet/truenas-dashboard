import { DashboardView } from "@/components/dashboard/DashboardView";
import { withAuthenticatedTrueNAS } from "@/lib/truenas/server";
import { fetchDashboard } from "@/lib/truenas/api";

export default async function DashboardPage() {
  const data = await withAuthenticatedTrueNAS(fetchDashboard);
  return <DashboardView initialData={data} />;
}
