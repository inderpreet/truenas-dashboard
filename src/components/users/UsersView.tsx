"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  PageHeader,
} from "@/components/ui/PagePrimitives";
import type { TrueNASGroup, TrueNASUser } from "@/lib/truenas/api";

export type UsersData = {
  users: TrueNASUser[];
  groups: TrueNASGroup[];
};

export function UsersView({ initialData }: { initialData: UsersData }) {
  const router = useRouter();
  const { users, groups } = initialData;

  const userNamesById = useMemo(() => {
    const map = new Map<number, string>();
    users.forEach((user) => map.set(user.id, user.username));
    return map;
  }, [users]);

  return (
    <div>
      <PageHeader
        title="Users & Groups"
        description="SMB-enabled TrueNAS accounts and groups."
        action={
          <button
            type="button"
            onClick={() => router.refresh()}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:bg-slate-900"
          >
            Refresh
          </button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={`SMB Users (${users.length})`}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="pb-3 pr-4">Username</th>
                  <th className="pb-3 pr-4">UID</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-t border-slate-800">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">{user.username}</div>
                      <div className="text-xs text-slate-500">
                        {user.full_name || "—"}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{user.uid}</td>
                    <td className="py-3 text-slate-300">
                      {user.locked ? "Locked" : "Active"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={`SMB Groups (${groups.length})`}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="pb-3 pr-4">Group</th>
                  <th className="pb-3 pr-4">GID</th>
                  <th className="pb-3">Members</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr key={group.id} className="border-t border-slate-800">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">
                        {group.name ?? group.group ?? group.gid}
                      </div>
                      <div className="text-xs text-slate-500">SMB enabled</div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{group.gid}</td>
                    <td className="py-3 text-slate-300">
                      {group.users.length > 0
                        ? group.users
                            .map((userId) => userNamesById.get(userId) ?? userId)
                            .join(", ")
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
