import { NextResponse } from "next/server";
import { fetchUsersAndGroups } from "@/lib/truenas/api";
import { withAuthenticatedTrueNAS } from "@/lib/truenas/server";

export async function GET() {
  try {
    const data = await withAuthenticatedTrueNAS(fetchUsersAndGroups);
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load users and groups";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
