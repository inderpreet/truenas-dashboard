import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { getDatasetTemplate } from "@/lib/dataset-templates";
import { createDataset } from "@/lib/truenas/api";
import { withAuthenticatedTrueNAS } from "@/lib/truenas/server";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    name?: string;
    templateId?: string;
    pool?: string;
  };

  if (!body.name?.trim() || !body.templateId) {
    return NextResponse.json(
      { error: "Dataset name and template are required." },
      { status: 400 },
    );
  }

  const datasetName = body.name.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(datasetName)) {
    return NextResponse.json(
      { error: "Dataset name contains invalid characters." },
      { status: 400 },
    );
  }

  const template = getDatasetTemplate(body.templateId);
  if (!template) {
    return NextResponse.json({ error: "Unknown template." }, { status: 400 });
  }

  const pool = body.pool?.trim() || config.truenas.defaultPool;

  try {
    const result = await withAuthenticatedTrueNAS((client) =>
      createDataset(client, pool, datasetName, template.options),
    );

    return NextResponse.json({ result, name: `${pool}/${datasetName}` });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create dataset";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
