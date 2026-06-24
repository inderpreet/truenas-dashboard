import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import {
  getEnvTrueNASAuth,
  withTrueNASClient,
} from "@/lib/truenas/client";

export async function resolveTrueNASAuth() {
  const session = await getSession();

  if (session.isLoggedIn && session.username && session.apiKey) {
    return {
      type: "api_key" as const,
      username: session.username,
      apiKey: session.apiKey,
    };
  }

  const envAuth = getEnvTrueNASAuth();
  if (envAuth) return envAuth;

  redirect("/login");
}

export async function hasTrueNASAccess(): Promise<boolean> {
  const session = await getSession();
  if (session.isLoggedIn && session.username && session.apiKey) {
    return true;
  }
  return getEnvTrueNASAuth() !== null;
}

export async function withAuthenticatedTrueNAS<T>(
  handler: Parameters<typeof withTrueNASClient<T>>[1],
): Promise<T> {
  const auth = await resolveTrueNASAuth();
  return withTrueNASClient(auth, handler);
}
