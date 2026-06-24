"use client";

import { useRouter } from "next/navigation";
import {
  Card,
  PageHeader,
  Stat,
} from "@/components/ui/PagePrimitives";
import { formatBytes, formatUptime } from "@/lib/format";
import type { Alert, Pool, SystemInfo } from "@/lib/truenas/api";

export type DashboardData = {
  systemInfo: SystemInfo;
  pools: Pool[];
  alerts: Alert[];
};

export function DashboardView({ initialData }: { initialData: DashboardData }) {
  const router = useRouter();
  const { systemInfo, pools, alerts } = initialData;
  const activeAlerts = alerts.filter((alert) => alert.level !== "INFO").slice(0, 5);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="System health, pools, and active alerts from your TrueNAS host."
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

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Hostname" value={systemInfo.hostname} />
        <Stat label="Version" value={systemInfo.version} />
        <Stat label="Uptime" value={formatUptime(systemInfo.uptime_seconds)} />
        <Stat
          label="CPU / RAM"
          value={`${systemInfo.cores} cores`}
          hint={formatBytes(systemInfo.physical_memory)}
        />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card title="Storage Pools">
          {pools.length === 0 ? (
            <p className="text-sm text-slate-400">No pools found.</p>
          ) : (
            <div className="space-y-3">
              {pools.map((pool) => {
                const usedPercent =
                  pool.size > 0
                    ? Math.round((pool.allocated / pool.size) * 100)
                    : 0;

                return (
                  <div
                    key={pool.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/50 p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-white">{pool.name}</p>
                        <p className="text-xs text-slate-500">
                          {pool.status} · {pool.healthy ? "Healthy" : "Degraded"}
                        </p>
                      </div>
                      <p className="text-sm text-slate-300">{usedPercent}% used</p>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-teal-500"
                        style={{ width: `${usedPercent}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {formatBytes(pool.allocated)} used · {formatBytes(pool.free)} free
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card title="Active Alerts">
          {activeAlerts.length === 0 ? (
            <p className="text-sm text-slate-400">No active alerts.</p>
          ) : (
            <ul className="space-y-3">
              {activeAlerts.map((alert) => (
                <li
                  key={alert.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/50 p-3"
                >
                  <p className="text-xs uppercase tracking-wide text-amber-400">
                    {alert.level}
                  </p>
                  <p className="mt-1 text-sm text-slate-200">{alert.text}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="System Summary" className="mt-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs uppercase text-slate-500">Product</dt>
            <dd className="mt-1 text-sm text-slate-200">
              {systemInfo.system_product || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Manufacturer</dt>
            <dd className="mt-1 text-sm text-slate-200">
              {systemInfo.system_manufacturer || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Model</dt>
            <dd className="mt-1 text-sm text-slate-200">
              {systemInfo.model || "—"}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
