function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function boolEnv(name: string, fallback: boolean): boolean {
  const value = process.env[name];
  if (value === undefined) return fallback;
  return value === "1" || value.toLowerCase() === "true";
}

export const config = {
  truenas: {
    host: requireEnv("TRUENAS_HOST", "truenas"),
    port: Number(requireEnv("TRUENAS_PORT", "443")),
    useSsl: boolEnv("TRUENAS_USE_SSL", true),
    verifySsl: boolEnv("TRUENAS_VERIFY_SSL", false),
    apiPath: requireEnv("TRUENAS_API_PATH", "/api/current"),
    apiVersion: requireEnv("TRUENAS_API_VERSION", "25.10.4"),
    defaultPool: requireEnv("TRUENAS_DEFAULT_POOL", "tank"),
    username: process.env.TRUENAS_USERNAME ?? "",
    apiKey: process.env.TRUENAS_API_KEY ?? "",
  },
  session: {
    password: requireEnv("SESSION_SECRET"),
    cookieName: requireEnv("SESSION_COOKIE_NAME", "truenas_session"),
    maxAge: Number(requireEnv("SESSION_MAX_AGE_SECONDS", "86400")),
    secure: boolEnv("SESSION_COOKIE_SECURE", false),
  },
  app: {
    port: Number(requireEnv("APP_PORT", "3000")),
  },
} as const;

export function getTrueNASWebSocketUrl(): string {
  const { host, port, useSsl, apiPath } = config.truenas;
  const protocol = useSsl ? "wss" : "ws";
  const normalizedPath = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  const defaultPort = useSsl ? 443 : 80;
  const portSuffix = port === defaultPort ? "" : `:${port}`;
  return `${protocol}://${host}${portSuffix}${normalizedPath}`;
}
