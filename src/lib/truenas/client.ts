import WebSocket from "ws";
import { getTrueNASWebSocketUrl, config } from "@/lib/config";
import {
  JsonRpcError,
  JsonRpcResponse,
  JsonRpcNotification,
  buildJsonRpcRequest,
  isJsonRpcNotification,
} from "@/lib/truenas/jsonrpc";

export type LoginResult = {
  response_type: string;
  reconnect_token?: string | null;
  user_info?: Record<string, unknown>;
};

export type TrueNASAuth = {
  type: "api_key";
  username: string;
  apiKey: string;
};

export class TrueNASClient {
  private ws: WebSocket | null = null;
  private nextId = 1;
  private pending = new Map<
    number | string,
    {
      resolve: (value: unknown) => void;
      reject: (error: Error) => void;
    }
  >();
  private onNotification?: (notification: JsonRpcNotification) => void;

  async connect(): Promise<void> {
    if (!config.truenas.useSsl) {
      throw new Error(
        "TrueNAS 25.10+ API keys require secure WebSocket (WSS). Set TRUENAS_USE_SSL=true.",
      );
    }

    const url = getTrueNASWebSocketUrl();
    this.ws = new WebSocket(url, {
      rejectUnauthorized: config.truenas.verifySsl,
    });

    await new Promise<void>((resolve, reject) => {
      const socket = this.ws;
      if (!socket) {
        reject(new Error("WebSocket failed to initialize"));
        return;
      }

      socket.once("open", () => resolve());
      socket.once("error", (error) => reject(error));
    });

    this.ws.on("message", (raw) => this.handleMessage(raw));
  }

  setNotificationHandler(
    handler: (notification: JsonRpcNotification) => void,
  ): void {
    this.onNotification = handler;
  }

  private handleMessage(raw: WebSocket.RawData): void {
    let message: JsonRpcResponse | JsonRpcNotification;
    try {
      message = JSON.parse(raw.toString()) as JsonRpcResponse | JsonRpcNotification;
    } catch {
      return;
    }

    if (isJsonRpcNotification(message)) {
      this.onNotification?.(message);
      return;
    }

    const pending = this.pending.get(message.id);
    if (!pending) return;

    this.pending.delete(message.id);

    if (message.error) {
      pending.reject(new JsonRpcError(message.error));
      return;
    }

    pending.resolve(message.result);
  }

  async call<T = unknown>(method: string, params: unknown[] = []): Promise<T> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error("TrueNAS WebSocket is not connected");
    }

    const id = this.nextId++;
    const payload = JSON.stringify(buildJsonRpcRequest(id, method, params));

    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
      });

      try {
        this.ws?.send(payload);
      } catch (error) {
        this.pending.delete(id);
        reject(
          error instanceof Error
            ? error
            : new Error("Failed to send JSON-RPC request"),
        );
      }
    });
  }

  async loginWithApiKey(username: string, apiKey: string): Promise<LoginResult> {
    return this.call<LoginResult>("auth.login_ex", [
      {
        mechanism: "API_KEY_PLAIN",
        username,
        api_key: apiKey,
        login_options: {
          user_info: true,
        },
      },
    ]);
  }

  async authenticate(auth: TrueNASAuth): Promise<LoginResult> {
    const login = await this.loginWithApiKey(auth.username, auth.apiKey);

    if (login.response_type !== "SUCCESS") {
      throw new Error(
        `TrueNAS authentication failed: ${login.response_type ?? "UNKNOWN"}`,
      );
    }

    return login;
  }

  async logout(): Promise<void> {
    try {
      await this.call("auth.logout");
    } catch {
      // Session may already be invalid.
    }
  }

  close(): void {
    for (const pending of this.pending.values()) {
      pending.reject(new Error("WebSocket connection closed"));
    }
    this.pending.clear();
    this.ws?.close();
    this.ws = null;
  }
}

export async function withTrueNASClient<T>(
  auth: TrueNASAuth,
  handler: (client: TrueNASClient) => Promise<T>,
): Promise<T> {
  const client = new TrueNASClient();
  await client.connect();

  try {
    await client.authenticate(auth);
    return await handler(client);
  } finally {
    client.close();
  }
}

export function getEnvTrueNASAuth(): TrueNASAuth | null {
  const username = config.truenas.username;
  const apiKey = config.truenas.apiKey;
  if (!username || !apiKey) return null;
  return { type: "api_key", username, apiKey };
}
