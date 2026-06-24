export const JSONRPC_VERSION = "2.0" as const;

export type JsonRpcRequest = {
  jsonrpc: typeof JSONRPC_VERSION;
  id: number | string;
  method: string;
  params: unknown[];
};

export type JsonRpcNotification = {
  jsonrpc: typeof JSONRPC_VERSION;
  method: string;
  params?: unknown;
};

export type JsonRpcErrorPayload = {
  code: number;
  message: string | null;
  data?: {
    error?: number;
    errname?: string;
    reason?: string;
    py_exception?: string;
  };
};

export type JsonRpcResponse = {
  jsonrpc: typeof JSONRPC_VERSION;
  id: number | string;
  result?: unknown;
  error?: JsonRpcErrorPayload;
};

export class JsonRpcError extends Error {
  readonly code: number;
  readonly errname?: string;
  readonly reason?: string;

  constructor(error: JsonRpcErrorPayload) {
    const detail = error.data?.reason || error.data?.errname;
    const message = detail
      ? `${error.message ?? "JSON-RPC error"}: ${detail}`
      : error.message ?? "JSON-RPC error";
    super(message);
    this.name = "JsonRpcError";
    this.code = error.code;
    this.errname = error.data?.errname;
    this.reason = error.data?.reason;
  }
}

export function isJsonRpcNotification(
  message: JsonRpcResponse | JsonRpcNotification,
): message is JsonRpcNotification {
  return !Object.hasOwn(message, "id");
}

export function buildJsonRpcRequest(
  id: number | string,
  method: string,
  params: unknown[] = [],
): JsonRpcRequest {
  return {
    jsonrpc: JSONRPC_VERSION,
    id,
    method,
    params,
  };
}
