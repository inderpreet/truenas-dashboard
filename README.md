# TrueNAS Console

Web UI for managing a TrueNAS SCALE host on your local network. Built with Next.js and the TrueNAS **25.10+ JSON-RPC 2.0 WebSocket API**.

Designed to run on a Raspberry Pi or any small machine on the same LAN as your NAS.

## Features

- **Dashboard** — system info, storage pools, active alerts
- **Users & Groups** — SMB-enabled accounts and groups only
- **Datasets & SMB** — ZFS datasets and SMB shares, with dataset creation from templates
- **Responsive layout** — sidebar navigation, mobile drawer, top bar (search placeholder for later)
- **API key auth** — connects to TrueNAS over WSS; credentials stay server-side

## Requirements

- TrueNAS SCALE **25.04+** (tested with **25.10.4**)
- Node.js **20+** (22 recommended for Docker image)
- TrueNAS user with API access and a generated **API key**
- WSS/HTTPS to the NAS (`TRUENAS_USE_SSL=true`). Plain HTTP/WebSocket can revoke API keys.

## Quick start

```bash
npm install
cp .env.example .env.local
# Edit .env.local — set TRUENAS_* and SESSION_SECRET
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If `TRUENAS_USERNAME` and `TRUENAS_API_KEY` are set in `.env.local`, the app uses them directly. Otherwise sign in at `/login` with your TrueNAS username and API key.

## Environment variables

Copy `.env.example` to `.env.local` and configure:

| Variable | Description |
|----------|-------------|
| `TRUENAS_HOST` | NAS hostname or IP (e.g. `truenas`) |
| `TRUENAS_PORT` | HTTPS/WSS port (default `443`) |
| `TRUENAS_USE_SSL` | Use `wss://` (must be `true` for API keys) |
| `TRUENAS_VERIFY_SSL` | Verify TLS cert (`false` for self-signed LAN certs) |
| `TRUENAS_API_PATH` | API endpoint (default `/api/current`) |
| `TRUENAS_API_VERSION` | Documentation reference (default `25.10.4`) |
| `TRUENAS_USERNAME` | TrueNAS user linked to the API key |
| `TRUENAS_API_KEY` | Generated API key string |
| `TRUENAS_DEFAULT_POOL` | Default ZFS pool for new datasets |
| `SESSION_SECRET` | Cookie encryption secret (32+ characters) |
| `SESSION_COOKIE_SECURE` | Set `true` only when serving the app over HTTPS |
| `APP_PORT` | Port for `npm start` / Docker (default `3000`) |

## Scripts

```bash
npm run dev      # development server
npm run build    # production build
npm run start    # run production server
npm run lint     # ESLint
```

## Docker (Raspberry Pi / LAN)

```bash
docker build -t truenas-console .
docker run -p 3000:3000 --env-file .env.local truenas-console
```

The image uses Next.js `standalone` output and listens on `0.0.0.0:3000`.

## Python API probe

Optional script to test TrueNAS connectivity and write a summary to `log.txt`:

```bash
pip install -r scripts/requirements.txt
python scripts/truenas_probe.py
```

Uses the same `.env.local` variables (`TRUENAS_USERNAME`, `TRUENAS_API_KEY`, etc.). Prompts for credentials if they are not set.

## Project structure

```
src/
  app/              # Next.js App Router pages and API routes
  components/       # UI (layout, dashboard, users, datasets)
  lib/
    truenas/        # JSON-RPC WebSocket client and API helpers
    config.ts       # Environment configuration
    session.ts      # Encrypted session cookies
scripts/
  truenas_probe.py  # Standalone API probe
```

## API notes

- All TrueNAS calls go through server-side WebSocket JSON-RPC (`auth.login_ex` with `API_KEY_PLAIN`).
- The browser never talks to TrueNAS directly.
- Dataset templates live in `src/lib/dataset-templates.ts` (General, Media, Backup, Sync).

## License

Private project.
