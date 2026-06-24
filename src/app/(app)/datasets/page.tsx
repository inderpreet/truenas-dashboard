import { DatasetsView } from "@/components/datasets/DatasetsView";
import { datasetTemplates } from "@/lib/dataset-templates";
import { config } from "@/lib/config";
import { fetchDatasetsAndShares } from "@/lib/truenas/api";
import { withAuthenticatedTrueNAS } from "@/lib/truenas/server";

export default async function DatasetsPage() {
  const data = await withAuthenticatedTrueNAS(fetchDatasetsAndShares);

  return (
    <DatasetsView
      initialData={data}
      templates={datasetTemplates}
      defaultPool={config.truenas.defaultPool}
    />
  );
}
