#!/usr/bin/env python3
"""Probe TrueNAS 25.10+ JSON-RPC 2.0 WebSocket API and write summary to log.txt."""

from __future__ import annotations

import json
import math
import os
import ssl
import sys
from datetime import datetime, timezone
from getpass import getpass
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from websocket import WebSocketTimeoutException, create_connection

ROOT_DIR = Path(__file__).resolve().parents[1]
LOG_FILE = ROOT_DIR / "log.txt"


def load_config() -> dict[str, Any]:
    load_dotenv(ROOT_DIR / ".env.local")
    load_dotenv(ROOT_DIR / ".env")

    host = os.getenv("TRUENAS_HOST", "truenas")
    port = int(os.getenv("TRUENAS_PORT", "443"))
    use_ssl = os.getenv("TRUENAS_USE_SSL", "true").lower() in {"1", "true", "yes"}
    verify_ssl = os.getenv("TRUENAS_VERIFY_SSL", "false").lower() in {"1", "true", "yes"}
    api_path = os.getenv("TRUENAS_API_PATH", "/api/current")
    if not api_path.startswith("/"):
        api_path = f"/{api_path}"

    protocol = "wss" if use_ssl else "ws"
    default_port = 443 if use_ssl else 80
    port_suffix = "" if port == default_port else f":{port}"
    ws_url = f"{protocol}://{host}{port_suffix}{api_path}"

    username = os.getenv("TRUENAS_USERNAME", "")
    api_key = os.getenv("TRUENAS_API_KEY", "")

    return {
        "ws_url": ws_url,
        "verify_ssl": verify_ssl,
        "use_ssl": use_ssl,
        "username": username,
        "api_key": api_key,
    }


def format_bytes(value: int | float | None) -> str:
    if value is None or value <= 0:
        return "0 B"
    units = ["B", "KB", "MB", "GB", "TB", "PB"]
    size = float(value)
    index = min(int(math.log(size, 1024)), len(units) - 1)
    scaled = size / (1024**index)
    precision = 0 if scaled >= 10 or index == 0 else 1
    return f"{scaled:.{precision}f} {units[index]}"


class TrueNASClient:
    def __init__(self, ws_url: str, verify_ssl: bool) -> None:
        self.ws_url = ws_url
        self.verify_ssl = verify_ssl
        self._ws = None
        self._next_id = 1

    def connect(self) -> None:
        sslopt = None
        if self.ws_url.startswith("wss://"):
            sslopt = {"cert_reqs": ssl.CERT_REQUIRED if self.verify_ssl else ssl.CERT_NONE}
        self._ws = create_connection(self.ws_url, timeout=30, sslopt=sslopt)

    def close(self) -> None:
        if self._ws is not None:
            self._ws.close()
            self._ws = None

    def call(self, method: str, params: list[Any] | None = None) -> Any:
        if self._ws is None:
            raise RuntimeError("WebSocket is not connected")

        request_id = self._next_id
        self._next_id += 1
        payload = {
            "jsonrpc": "2.0",
            "id": request_id,
            "method": method,
            "params": params or [],
        }
        self._ws.send(json.dumps(payload))

        while True:
            raw = self._ws.recv()
            message = json.loads(raw)
            if message.get("id") != request_id:
                continue
            if "error" in message:
                error = message["error"]
                raise RuntimeError(error.get("message", "TrueNAS API call failed"))
            return message.get("result")

    def login(self, username: str, api_key: str) -> None:
        if not self.ws_url.startswith("wss://"):
            raise RuntimeError(
                "TrueNAS 25.10+ API keys require secure WebSocket (wss://). "
                "Set TRUENAS_USE_SSL=true."
            )

        result = self.call(
            "auth.login_ex",
            [
                {
                    "mechanism": "API_KEY_PLAIN",
                    "username": username,
                    "api_key": api_key,
                    "login_options": {"user_info": True},
                }
            ],
        )
        if result.get("response_type") != "SUCCESS":
            raise RuntimeError(f"Login failed: {result.get('response_type', 'UNKNOWN')}")


def fetch_all(client: TrueNASClient) -> dict[str, Any]:
    system_info = client.call("system.info")
    pools = client.call("pool.query")
    alerts = client.call("alert.list")
    users = client.call("user.query", [[["smb", "=", True]]])
    groups = client.call("group.query", [[["smb", "=", True]]])
    datasets = client.call(
        "pool.dataset.query",
        [[], {"extra": {"flat": True}}],
    )
    smb_shares = client.call("sharing.smb.query")

    return {
        "system_info": system_info,
        "pools": pools,
        "alerts": alerts,
        "users": users,
        "groups": groups,
        "datasets": datasets,
        "smb_shares": smb_shares,
    }


def build_log_text(data: dict[str, Any]) -> str:
    system = data["system_info"]
    lines: list[str] = []
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    lines.append(f"TrueNAS API probe @ {timestamp}")
    lines.append("=" * 72)
    lines.append("")
    lines.append("DASHBOARD")
    lines.append("-" * 72)
    lines.append(f"Hostname:      {system.get('hostname', 'n/a')}")
    lines.append(f"Version:       {system.get('version', 'n/a')}")
    lines.append(f"Uptime (sec):  {system.get('uptime_seconds', 'n/a')}")
    lines.append(f"CPU cores:     {system.get('cores', 'n/a')}")
    lines.append(f"Memory:        {format_bytes(system.get('physical_memory'))}")
    lines.append(f"Product:       {system.get('system_product', 'n/a')}")
    lines.append(f"Manufacturer:  {system.get('system_manufacturer', 'n/a')}")
    lines.append(f"Model:         {system.get('model', 'n/a')}")
    lines.append("")

    lines.append("POOLS")
    lines.append("-" * 72)
    for pool in data["pools"]:
        size = pool.get("size", 0) or 0
        allocated = pool.get("allocated", 0) or 0
        used_pct = round((allocated / size) * 100) if size else 0
        lines.append(
            f"- {pool.get('name')}: {pool.get('status')} | "
            f"healthy={pool.get('healthy')} | used={used_pct}% | "
            f"allocated={format_bytes(allocated)} | free={format_bytes(pool.get('free'))}"
        )
    if not data["pools"]:
        lines.append("- none")
    lines.append("")

    lines.append("ALERTS")
    lines.append("-" * 72)
    active_alerts = [alert for alert in data["alerts"] if alert.get("level") != "INFO"]
    for alert in active_alerts[:10]:
        lines.append(f"- [{alert.get('level')}] {alert.get('text')}")
    if not active_alerts:
        lines.append("- none")
    lines.append("")

    lines.append("USERS")
    lines.append("-" * 72)
    for user in data["users"]:
        lines.append(
            f"- {user.get('username')} (uid={user.get('uid')}) | "
            f"smb={user.get('smb')} | locked={user.get('locked')}"
        )
    if not data["users"]:
        lines.append("- none")
    lines.append("")

    lines.append("GROUPS")
    lines.append("-" * 72)
    for group in data["groups"]:
        member_count = len(group.get("users") or [])
        lines.append(
            f"- {group.get('name') or group.get('group')} (gid={group.get('gid')}) | "
            f"members={member_count} | smb={group.get('smb')}"
        )
    if not data["groups"]:
        lines.append("- none")
    lines.append("")

    lines.append("DATASETS")
    lines.append("-" * 72)
    for dataset in data["datasets"]:
        used = (dataset.get("used") or {}).get("parsed", 0)
        available = (dataset.get("available") or {}).get("parsed", 0)
        compression = (dataset.get("compression") or {}).get("parsed", "n/a")
        lines.append(
            f"- {dataset.get('name') or dataset.get('id')} | used={format_bytes(used)} | "
            f"available={format_bytes(available)} | compression={compression}"
        )
    if not data["datasets"]:
        lines.append("- none")
    lines.append("")

    lines.append("SMB SHARES")
    lines.append("-" * 72)
    for share in data["smb_shares"]:
        lines.append(
            f"- {share.get('name')} | path={share.get('path')} | "
            f"enabled={share.get('enabled')}"
        )
    if not data["smb_shares"]:
        lines.append("- none")
    lines.append("")

    lines.append("RAW JSON")
    lines.append("-" * 72)
    lines.append(json.dumps(data, indent=2, default=str))

    return "\n".join(lines) + "\n"


def main() -> int:
    config = load_config()
    username = config["username"] or input("TrueNAS username: ").strip()
    api_key = config["api_key"] or getpass("TrueNAS API key: ")

    if not username or not api_key:
        print("Username and API key are required.", file=sys.stderr)
        return 1

    client = TrueNASClient(config["ws_url"], config["verify_ssl"])

    try:
        print(f"Connecting to {config['ws_url']} (JSON-RPC 2.0 / WSS) ...")
        client.connect()
        client.login(username, api_key)
        data = fetch_all(client)
        log_text = build_log_text(data)
        LOG_FILE.write_text(log_text, encoding="utf-8")
        print(f"Wrote {LOG_FILE}")
        return 0
    except (OSError, WebSocketTimeoutException, RuntimeError, json.JSONDecodeError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    finally:
        client.close()


if __name__ == "__main__":
    raise SystemExit(main())
