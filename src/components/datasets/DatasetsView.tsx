"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import {
  Card,
  PageHeader,
} from "@/components/ui/PagePrimitives";
import { formatBytes } from "@/lib/format";
import type { Dataset, SmbShare } from "@/lib/truenas/api";
import type { DatasetTemplate } from "@/lib/dataset-templates";

export type DatasetsData = {
  datasets: Dataset[];
  smbShares: SmbShare[];
};

type DatasetsViewProps = {
  initialData: DatasetsData;
  templates: DatasetTemplate[];
  defaultPool: string;
};

export function DatasetsView({
  initialData,
  templates,
  defaultPool,
}: DatasetsViewProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [datasetName, setDatasetName] = useState("");
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [pool, setPool] = useState(defaultPool);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);

    try {
      const response = await fetch("/api/datasets/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: datasetName,
          templateId,
          pool,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Failed to create dataset");
      }

      setModalOpen(false);
      setDatasetName("");
      router.refresh();
    } catch (createErr) {
      setCreateError(
        createErr instanceof Error
          ? createErr.message
          : "Failed to create dataset",
      );
    } finally {
      setCreating(false);
    }
  }

  const { datasets, smbShares } = initialData;

  return (
    <div>
      <PageHeader
        title="Datasets & SMB"
        description="ZFS datasets and SMB share configuration."
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.refresh()}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:bg-slate-900"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400"
            >
              <Plus className="h-4 w-4" />
              New dataset
            </button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={`Datasets (${datasets.length})`}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Used</th>
                  <th className="pb-3 pr-4">Available</th>
                  <th className="pb-3">Compression</th>
                </tr>
              </thead>
              <tbody>
                {datasets.map((dataset) => (
                  <tr key={dataset.id} className="border-t border-slate-800">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">
                        {dataset.name ?? dataset.id}
                      </div>
                      <div className="text-xs text-slate-500">
                        {dataset.mountpoint ?? "—"}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {formatBytes(dataset.used?.parsed ?? 0)}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {formatBytes(dataset.available?.parsed ?? 0)}
                    </td>
                    <td className="py-3 text-slate-300">
                      {dataset.compression?.parsed ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={`SMB Shares (${smbShares.length})`}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="pb-3 pr-4">Share</th>
                  <th className="pb-3 pr-4">Path</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {smbShares.map((share) => (
                  <tr key={share.id} className="border-t border-slate-800">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">
                        {share.name ?? share.path}
                      </div>
                      <div className="text-xs text-slate-500">
                        {share.comment || share.purpose || "—"}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{share.path}</td>
                    <td className="py-3 text-slate-300">
                      {share.enabled ? "Enabled" : "Disabled"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-950 p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-white">Create dataset</h2>
            <p className="mt-1 text-sm text-slate-400">
              Pick template. Dataset created under pool `{defaultPool}` unless changed.
            </p>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Pool</span>
                <input
                  value={pool}
                  onChange={(event) => setPool(event.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none focus:border-teal-500"
                  required
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Dataset name</span>
                <input
                  value={datasetName}
                  onChange={(event) => setDatasetName(event.target.value)}
                  placeholder="media-library"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none focus:border-teal-500"
                  required
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-slate-300">Template</span>
                <select
                  value={templateId}
                  onChange={(event) => setTemplateId(event.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none focus:border-teal-500"
                  required
                >
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </label>

              {templateId ? (
                <p className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-sm text-slate-400">
                  {templates.find((template) => template.id === templateId)?.description}
                </p>
              ) : null}

              {createError ? (
                <p className="text-sm text-red-300">{createError}</p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-60"
                >
                  {creating ? "Creating..." : "Create dataset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
