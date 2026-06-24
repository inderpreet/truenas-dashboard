import { UsersView } from "@/components/users/UsersView";
import { fetchUsersAndGroups } from "@/lib/truenas/api";
import { withAuthenticatedTrueNAS } from "@/lib/truenas/server";

export default async function UsersPage() {
  const data = await withAuthenticatedTrueNAS(fetchUsersAndGroups);
  return <UsersView initialData={data} />;
}
