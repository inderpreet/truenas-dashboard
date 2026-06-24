import { NextResponse } from "next/server";
import { withAuthenticatedTrueNAS } from "@/lib/truenas/server";
import { fetchDashboard } from "@/lib/truenas/api";

export async function GET() {
  try {
    const data = await withAuthenticatedTrueNAS(fetchDashboard);
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load dashboard";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
