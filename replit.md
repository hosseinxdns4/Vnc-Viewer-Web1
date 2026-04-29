# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Hosts a browser-based VNC client (`vnc-viewer`) backed by a shared API server that proxies WebSocket traffic to remote VNC servers.

## Artifacts

- `artifacts/vnc-viewer` — React + Vite SPA at `/` that renders a VNC connection form and a noVNC-powered remote-desktop viewer. Saves named server profiles in `localStorage` (passwords are never persisted). Includes a one-click "Connect to the Replit desktop" button that targets the in-container VNC server.
- `artifacts/api-server` — Express 5 API at `/api`. Also exposes a WebSocket-to-TCP proxy at `/ws/vnc?host=...&port=...` that bridges the browser's WebSocket connection to a real VNC server using Node's `net` module. Implementation in `artifacts/api-server/src/lib/vnc-proxy.ts`. Set `VNC_ALLOWED_PORTS` (comma-separated) to restrict reachable VNC ports.
- `artifacts/mockup-sandbox` — Canvas/mockup workspace (kept from scaffold).

## In-container VNC desktop

A TigerVNC `Xvnc` server runs inside the Replit container so the viewer can show a real Linux desktop:

- **Workflow**: `VNC Server` → `bash scripts/start-vnc.sh` (output type: console).
- **System packages** (installed via system dependency manager): `tigervnc`, `xterm`, `fluxbox`, `xorg.xauth`, `xorg.xrandr`, `chromium`, `firefox`, `brave`, `jq`, `xdotool`.
- **Listens on**: `localhost:5901` (display `:1`).
- **Password**: defaults to `replit`. Override by setting the `VNC_PASSWORD` env var (the script regenerates `~/.vnc/passwd` on each start when set).
- **Geometry / depth**: configurable via `VNC_GEOMETRY` (default `1280x800`) and `VNC_DEPTH` (default `24`).
- **Window manager**: `fluxbox`, plus an `xterm` autostarted at login so the desktop isn't blank. Right-click the desktop for a menu with all installed browsers.
- **Browsers available**: Chromium, Firefox, Brave. Google Chrome, Opera, and Vivaldi are not available in the Nix package set used by Replit.
- The frontend reaches it through the WebSocket proxy: `host=localhost`, `port=5901`.

## Desktop autostart programs

User-managed list of shell commands that run automatically on each VNC server boot, plus an on-demand launcher.

- **Storage**: `~/.vnc/autostart.json` (shape: `{ "programs": [{ id, name, command, enabled }] }`). Seeded with Chromium (enabled), Firefox, and Brave (disabled) on first run.
- **API endpoints** (api-server):
  - `GET /api/desktop/programs` — return the saved program list.
  - `PUT /api/desktop/programs` — replace the saved list (zod-validated).
  - `POST /api/desktop/launch` `{ command }` — spawn the command on display `:1` (used by the "Launch now" button so you don't need to restart the VNC server).
- **Boot loop**: `scripts/start-vnc.sh` reads the JSON with `jq` after the desktop is up and runs every entry whose `enabled` is true.
- **UI**: a "Manage desktop programs & autostart" dialog in the connection form (`DesktopProgramsDialog.tsx`, helpers in `lib/desktop-api.ts`). Add / edit / delete entries, toggle autostart, or click "Launch now" to start any command immediately.

## Captcha / bot detection

Some sites (Cloudflare Turnstile, hCaptcha, reCAPTCHA) may still challenge the in-container browser because Replit egress IPs are datacenter IPs — that part can't be hidden. The chromium launcher passes `--disable-blink-features=AutomationControlled` and uses a dedicated user data dir so it doesn't carry automation fingerprints; trying Firefox or Brave from the autostart manager often gets through when Chromium can't.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5 + `ws`
- **Frontend**: React + Vite + Tailwind v4 + shadcn/ui + `@novnc/novnc`
- **Database**: PostgreSQL + Drizzle ORM (available, currently unused)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/vnc-viewer run dev` — run the VNC viewer frontend locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
