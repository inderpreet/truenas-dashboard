import { NextResponse } from "next/server";
import { datasetTemplates } from "@/lib/dataset-templates";
import { config } from "@/lib/config";

export async function GET() {
  return NextResponse.json({
    templates: datasetTemplates,
    defaultPool: config.truenas.defaultPool,
  });
}
