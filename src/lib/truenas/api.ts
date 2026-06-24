import { TrueNASClient } from "@/lib/truenas/client";

export type SystemInfo = {
  version: string;
  hostname: string;
  uptime_seconds: number;
  system_product: string;
  system_manufacturer: string;
  physical_memory: number;
  model: string;
  cores: number;
  loadavg: number[];
};

export type Pool = {
  id: number;
  name: string;
  status: string;
  healthy: boolean;
  size: number;
  allocated: number;
  free: number;
};

export type Alert = {
  id: string;
  level: string;
  text: string;
  datetime: { $date: number };
};

export type TrueNASUser = {
  id: number;
  username: string;
  full_name: string;
  uid: number;
  groups: number[];
  locked: boolean;
  smb: boolean;
  email: string | null;
};

export type TrueNASGroup = {
  id: number;
  gid: number;
  name?: string;
  group?: string;
  users: number[];
  smb: boolean;
};

export type Dataset = {
  id: string;
  name?: string;
  type: string;
  mountpoint?: string;
  used?: { parsed: number; rawvalue: string };
  available?: { parsed: number; rawvalue: string };
  compression?: { parsed: string; rawvalue: string };
};

export type SmbShare = {
  id: number;
  name?: string;
  path: string;
  enabled: boolean;
  comment: string;
  purpose: string;
};

function groupLabel(group: TrueNASGroup): string {
  return group.name ?? group.group ?? String(group.gid);
}

function shareLabel(share: SmbShare): string {
  return share.name ?? share.path ?? String(share.id);
}

export async function fetchDashboard(client: TrueNASClient) {
  const [systemInfo, pools, alerts] = await Promise.all([
    client.call<SystemInfo>("system.info"),
    client.call<Pool[]>("pool.query"),
    client.call<Alert[]>("alert.list"),
  ]);

  return { systemInfo, pools, alerts };
}

export async function fetchUsersAndGroups(client: TrueNASClient) {
  const [users, groups] = await Promise.all([
    client.call<TrueNASUser[]>("user.query", [[["smb", "=", true]]]),
    client.call<TrueNASGroup[]>("group.query", [[["smb", "=", true]]]),
  ]);

  return {
    users: [...users].sort((a, b) => a.username.localeCompare(b.username)),
    groups: [...groups].sort((a, b) => groupLabel(a).localeCompare(groupLabel(b))),
  };
}

export async function fetchDatasetsAndShares(client: TrueNASClient) {
  const [datasets, smbShares] = await Promise.all([
    client.call<Dataset[]>("pool.dataset.query", [[], { extra: { flat: true } }]),
    client.call<SmbShare[]>("sharing.smb.query"),
  ]);

  return {
    datasets: [...datasets]
      .map((dataset) => ({
        ...dataset,
        name: dataset.name ?? dataset.id,
      }))
      .sort((a, b) => a.name!.localeCompare(b.name!)),
    smbShares: [...smbShares].sort((a, b) =>
      shareLabel(a).localeCompare(shareLabel(b)),
    ),
  };
}

export async function createDataset(
  client: TrueNASClient,
  pool: string,
  datasetName: string,
  templateOptions: Record<string, string>,
) {
  const name = `${pool}/${datasetName}`;
  return client.call("pool.dataset.create", [
    {
      name,
      type: "FILESYSTEM",
      ...templateOptions,
    },
  ]);
}
