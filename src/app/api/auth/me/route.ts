import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { getSession } from "@/lib/session";
import { hasTrueNASAccess } from "@/lib/truenas/server";

export async function GET() {
  if (!(await hasTrueNASAccess())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await getSession();
  const username = session.username || config.truenas.username;

  return NextResponse.json({ username });
}
