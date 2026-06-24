import { NextResponse } from "next/server";
import { fetchDatasetsAndShares } from "@/lib/truenas/api";
import { withAuthenticatedTrueNAS } from "@/lib/truenas/server";

export async function GET() {
  try {
    const data = await withAuthenticatedTrueNAS(fetchDatasetsAndShares);
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load datasets";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
