# proxy-analytics playground

Small apps that use [proxy-analytics](https://github.com/overthemike/proxy-analytics) in every way it supports,
against a mock API, so you can watch reports fill in on the dashboard
([proxy-analytics-cloud](https://github.com/overthemike/proxy-analytics-cloud)). No real API or database needed.

| App             | Port        | Dashboard API                    | What it exercises                                                                                                               |
| --------------- | ----------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `apps/react`    | 5173        | **React** (browser key)          | Vite + React: `fetch` + TanStack Query, axios, ky + SWR, raw `XMLHttpRequest`, a Zustand store that copies results (bulk reads) |
| `apps/next`     | 3002        | **Next** (server key)            | Next.js 16 server components on `select('*')`, `.single()` with an embed, a server action, a narrow query, via `supabase-js`    |
|                 |             | **Next** (browser key)           | a client component fetching the app's own route handler                                                                        |
| `apps/node`     | 4003        | **Node** (server key)            | plain `node:http`, no framework: a long-running backend-for-frontend that flushes on a timer                                    |
| `apps/mock-api` | 4001, 54321 | –                                | **the API being measured** (no SDK, no key): REST with deliberately overfetched JSON, plus a fake Supabase for `supabase-js`   |

The React app also shows a **Local view** panel (field usage straight from the SDK), so it's useful before the
dashboard is set up.

## Setup

```bash
pnpm install
pnpm dev
```

The apps use the published [`proxy-analytics`](https://www.npmjs.com/package/proxy-analytics) from npm, the same
build your testers install. To pick up a newer release: `pnpm up -r proxy-analytics`. If one app fails to start (a
busy port, say), the others keep running; Ctrl+C stops them all.

### Working on the SDK itself

To try unreleased SDK changes, link your local checkout instead. Keep the two repos side by side:

```
code/
  proxy-analytics/              ← the SDK repo
  proxy-analytics-playground/   ← this repo
```

```bash
(cd ../proxy-analytics && pnpm install)   # once
pnpm sdk:use-local                        # point the apps at ../proxy-analytics
pnpm dev:local                            # build the SDK, rebuild it on save, run the apps
pnpm sdk:use-npm                          # back to the npm package when you're done
```

`sdk:use-local` adds a `pnpm.overrides` entry and reinstalls; `sdk:use-npm` removes it. Switch back before
committing so the repo keeps pointing at npm. If your checkout lives elsewhere, set `PROXY_ANALYTICS_DIR` to it for
all of these.

In `dev:local`, SDK changes show up in the apps as you save. One exception: after changing the SDK's **worker**
(`src/worker/*`), restart `pnpm dev:local` (or run `pnpm sdk:build`), since the watcher doesn't rebuild the inlined
worker.

### Keys

In the dashboard (proxy-analytics-cloud on port 3000, or your deployed one), create three APIs. Next gets two keys,
one of each type, because it sends from the server (Supabase reads) and from the browser (the shop page):

| Dashboard API      | Key                | Allowed origin          | Goes in                                    |
| ------------------ | ------------------ | ----------------------- | ------------------------------------------ |
| **React**          | browser `pa_pub_…` | `http://localhost:5173` | `apps/react/.env.local` → `VITE_PA_KEY`    |
| **Next**           | server `pa_sec_…`  | –                       | `apps/next/.env.local` → `PA_SERVER_KEY`   |
|                    | browser `pa_pub_…` | `http://localhost:3002` | `apps/next/.env.local` → `NEXT_PUBLIC_PA_KEY` |
| **Node**           | server `pa_sec_…`  | –                       | `apps/node/.env` (**not** `.env.local`) → `PA_SERVER_KEY` |

Allowed origins are where each app's pages run (not the dashboard's address). Server keys ignore them.

Each app has a `.env.example` to copy (dotfiles are hidden in most file browsers). Paste just the key; the apps build
the ingest URL (`http://localhost:3000/api/collect?key=…`). If your dashboard runs elsewhere, set the
`*_COLLECT_URL` variable shown in each `.env.example`. A browser key where a server key belongs (or the reverse) is
caught with a warning instead of being sent.

`APP_SUPABASE_URL` in the Next app is **that app's own database** (the fake Supabase in `apps/mock-api`), standing in
for a customer's Supabase. It has nothing to do with the dashboard's Supabase, which the apps never see.

Without keys everything still runs: the React app shows its local view, and the server apps log their batches.

With keys, each app logs where it sends (`[node] sending to http://localhost:3000/api/collect?key=pa_sec_47rL…`), a
line per batch, and any failure with a hint, e.g. `flush failed: collector responded 401 (the dashboard does not
recognise this key …)`. If a dashboard key's "Last used" stays at "never", the terminal says why.

## Run

```bash
pnpm dev       # all four apps (pnpm dev:local adds the SDK watcher)
pnpm traffic   # drives every app in Chrome, then waits for the flushes (pnpm traffic --rounds 5)
```

`pnpm traffic` uses your installed Chrome (`CHROME_PATH=/path/to/chrome` to point elsewhere). Or click around
yourself: http://localhost:5173, http://localhost:3002, http://localhost:4003/bff/home.

## What the reports should show

| Dashboard API  | Endpoint                               | Expect                                                                                   |
| -------------- | -------------------------------------- | ---------------------------------------------------------------------------------------- |
| React          | `GET …/api/products`                   | name, price, stock read; ~29 of 33 fields never read                                     |
|                | `GET …/api/products/:id`               | name, description, first image, price, rating read                                       |
|                | `GET …/api/search`                     | some fields **bulk only**: the Zustand store spreads each result                         |
| Next           | `GET cases?select=*`                   | title, status, id, assigned_to read; a suggested narrower `.select(…)`                   |
|                | `GET cases?select=*,client:clients(*)` | title, status, client.name read                                                          |
|                | `PATCH cases?select=id,status`         | from the "Close case" server action (each case closes once; restart `pnpm dev` to reset) |
|                | `GET clients?select=id,name`           | **0 unused**: the control                                                                |
| Next           | `GET /api/products`                    | name and price read, from a client component                                             |
| Node           | `GET …/api/me`, `GET …/api/products`   | 2 of 24 fields of `/me` used; id, name, price, stock of products                         |

Try the loop: copy a suggested `.select(…)` into `apps/next/app/page.tsx`, run traffic again, and the never-read
columns disappear from the report (the mock honours select lists).

## Ports

| 3000 dashboard | 3002 Next | 4001 mock REST API | 4003 Node | 5173 React | 54321 fake Supabase |
| -------------- | --------- | ------------------ | --------- | ---------- | ------------------- |
