import { NextRequest, NextResponse } from "next/server";
import { TrueNASClient } from "@/lib/truenas/client";
import { getSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    username?: string;
    apiKey?: string;
  };

  if (!body.username || !body.apiKey) {
    return NextResponse.json(
      { error: "Username and API key are required." },
      { status: 400 },
    );
  }

  const client = new TrueNASClient();

  try {
    await client.connect();
    const login = await client.loginWithApiKey(body.username, body.apiKey);

    if (login.response_type !== "SUCCESS") {
      return NextResponse.json(
        { error: "Invalid API key or insufficient permissions." },
        { status: 401 },
      );
    }

    const session = await getSession();
    session.username = body.username;
    session.apiKey = body.apiKey;
    session.isLoggedIn = true;
    await session.save();

    return NextResponse.json({
      username: body.username,
      userInfo: login.user_info ?? null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to connect to TrueNAS";
    return NextResponse.json({ error: message }, { status: 502 });
  } finally {
    client.close();
  }
}
