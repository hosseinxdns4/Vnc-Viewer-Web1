# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Hosts a browser-based VNC client (`vnc-viewer`) backed by a shared API server that proxies WebSocket traffic to remote VNC servers.

## Artifacts

- `artifacts/vnc-viewer` — React + Vite SPA at `/` that renders a VNC connection form and a noVNC-powered remote-desktop viewer. Saves named server profiles in `localStorage` (passwords are never persisted).
- `artifacts/api-server` — Express 5 API at `/api`. Also exposes a WebSocket-to-TCP proxy at `/ws/vnc?host=...&port=...` that bridges the browser's WebSocket connection to a real VNC server using Node's `net` module. Implementation in `artifacts/api-server/src/lib/vnc-proxy.ts`. Set `VNC_ALLOWED_PORTS` (comma-separated) to restrict reachable VNC ports.
- `artifacts/mockup-sandbox` — Canvas/mockup workspace (kept from scaffold).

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
