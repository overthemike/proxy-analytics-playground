# proxy-analytics playground

Small apps that use [proxy-analytics](https://github.com/overthemike/proxy-analytics) in every way it supports,
against a mock backend, so you can watch reports fill in on the dashboard
([proxy-analytics-cloud](https://github.com/overthemike/proxy-analytics-cloud)). No real API or database needed.

| App                 | Port            | Tracks                         | Covers                                                                                                                           |
| ------------------- | --------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `apps/mock-backend` | 4001, 54321     | –                              | REST API with deliberately overfetched JSON, plus a fake Supabase (PostgREST subset) so `supabase-js` works with no project      |
| `apps/react-spa`    | 5173            | browser, browser key           | Vite + React: `fetch` + TanStack Query, axios, ky + SWR, raw `XMLHttpRequest`, a Zustand store that copies results (bulk reads) |
| `apps/next-app`     | 3002            | server key **and** browser key | Next.js 16: server components on `select('*')`, `.single()` with an embed, a server action, a narrow query, a client page        |
| `apps/node-bff`     | 4003            | server, server key             | Plain `node:http`, no framework: a long-running backend-for-frontend that flushes on a timer                                     |

The SPA also shows a **Local view** panel (field usage straight from the SDK's batches), so it's useful even before the
dashboard is set up.

## Setup

```bash
pnpm install
```

The SDK comes from `vendor/proxy-analytics.tgz`, built from the proxy-analytics repo. After changing the SDK, rebuild
it from your checkout (defaults to `../proxy-analytics`):

```bash
PROXY_ANALYTICS_DIR=../proxy-analytics pnpm sdk:pack
```

### Keys

Run the dashboard (proxy-analytics-cloud, `npm run dev` on port 3000, or use your deployed one) and create four
APIs. Separate APIs keep each style's report apart:

| API in the dashboard        | Key     | Allowed origin          | Goes in                                                       |
| --------------------------- | ------- | ----------------------- | ------------------------------------------------------------- |
| Playground SPA              | browser | `http://localhost:5173` | `apps/react-spa/.env.local` → `VITE_PA_ENDPOINT`              |
| Playground Next (browser)   | browser | `http://localhost:3002` | `apps/next-app/.env.local` → `NEXT_PUBLIC_PA_ENDPOINT`        |
| Playground Next (server)    | server  | –                       | `apps/next-app/.env.local` → `PA_SERVER_ENDPOINT`             |
| Playground BFF              | server  | –                       | `apps/node-bff/.env` → `PA_SERVER_ENDPOINT`                   |

Each app has a `.env.example` to copy. The value is the full ingest URL with the key:
`http://localhost:3000/api/collect?key=pa_pub_…`.

Without keys everything still runs: the SPA shows its local view, and the server apps log their batches.

## Run

```bash
pnpm dev       # all four apps
pnpm traffic   # drives every app in Chrome, then waits for the flushes (pnpm traffic --rounds 5)
```

`pnpm traffic` uses your installed Chrome (`CHROME_PATH=/path/to/chrome` to point elsewhere). Or click around
yourself: http://localhost:5173, http://localhost:3002, http://localhost:4003/bff/home.

## What the reports should show

| API                       | Endpoint                               | Expect                                                                                     |
| ------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ |
| Playground SPA            | `GET …/api/products`                   | name, price, stock read; ~29 of 33 fields never read                                       |
|                           | `GET …/api/products/:id`               | name, description, first image, price, rating read                                         |
|                           | `GET …/api/search`                     | some fields **bulk only**: the Zustand store spreads each result                           |
| Playground Next (server)  | `GET cases?select=*`                   | title, status, id, assigned_to read; a suggested narrower `.select(…)`                     |
|                           | `GET cases?select=*,client:clients(*)` | title, status, client.name read                                                            |
|                           | `PATCH cases?select=id,status`         | from the "Close case" server action (each case closes once; restart the mock to reset)    |
|                           | `GET clients?select=id,name`           | **0 unused**: the control                                                                  |
| Playground Next (browser) | `GET /api/products`                    | name and price read, from a client component                                               |
| Playground BFF            | `GET …/api/me`, `GET …/api/products`   | 2 of 24 fields of `/me` used; id, name, price, stock of products                           |

Try the loop: copy a suggested `.select(…)` into `apps/next-app/app/page.tsx`, run traffic again, and the never-read
columns disappear from the report (the mock honours select lists).

## Ports

| 3000 dashboard | 3002 Next.js | 4001 REST API | 4003 BFF | 5173 SPA | 54321 fake Supabase |
| -------------- | ------------ | ------------- | -------- | -------- | ------------------- |
