# AGENTS.md

## Project context

SkyGuard Voice is a **TanStack Start** app (React 19, plain JavaScript, no TypeScript) with a **Supabase (Postgres)** database, hosted on **Render** as a Node web service. There is **no login**: the console opens directly and the "View as" role switcher is a display filter only. See `README.md` for setup and deployment.

## Key files

- `src/routes/__root.jsx`: the HTML document and providers. There is no `index.html`.
- `src/routes/index.jsx`: the scroll-driven landing page at `/` (components in `src/components/landing/`). `src/routes/landing.jsx` redirects old `/landing` links to `/`.
- `src/routes/_console.jsx`: the console layout (sidebar, header, role switcher). Every console page lives under `src/routes/_console/` (`overview.jsx` → `/overview`, `stations.$stationId.jsx` → `/stations/$stationId`).
- `src/routes/api/health.js`: `GET /api/health`, Render's health check and the keep-alive ping target.
- `src/lib/services.js`: **all business logic**, as plain async functions `(db, data, actor)`. Unit-tested directly.
- `src/lib/server-fns.js`: write/action server functions. Each validates input with zod and calls a service.
- `src/lib/queries.js`: read-only server functions. `src/lib/data.js` wraps them for the pages.
- `src/lib/skyguard.js`: pure domain logic (detector, reply classifier, prompts).
- `src/lib/db/index.js`: `getDb()`. Supabase when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, otherwise the in-memory store `src/lib/localDb.js`. Both expose the same entity API (`list`, `filter`, `count`, `get`, `create`, `update`, `updateMany`, `delete`).
- `src/lib/db/supabase.js`: the Supabase adapter and the entity → table map (`TABLES`).
- `supabase/migrations/0001_init.sql`, `supabase/seed.sql`: database schema and demo data.
- `server.mjs`: production entry (`npm start`): serves `dist/client`, hands everything else to TanStack.
- `render.yaml`: Render Blueprint. `src/routeTree.gen.ts` is generated; never edit it.

## Rules

- **Server functions:** spell out `createServerFn(...)` directly in each export. TanStack's compiler only turns direct calls into endpoints; wrapping them in a helper breaks them ("Invalid server function ID").
- **Database access only on the server**, through `getDb()`. Never import `src/lib/db` or `@supabase/supabase-js` from components or pages, and never expose `SUPABASE_SERVICE_ROLE_KEY` (no `VITE_` prefix, no client code).
- **Every server function is a public HTTP endpoint** (there is no login). Validate all input with zod, bound string lengths, and use `z.enum` for choices.
- **Schema changes:** add a new migration file in `supabase/migrations/`, update `TABLES` if a table is added, and keep the memory seed (`localDb.js`) and `supabase/seed.sql` in sync. `tests/db.test.js` fails if the app writes a field the migration lacks.
- **The audit log is append-only** (a database trigger rejects update/delete). Record changes by inserting new entries.
- **INC-/TKT- references** come from database sequences (and the memory store's equivalent). Never compute them from counts.
- Server and first client render must match: read `window`, `document` and storage only in effects and handlers; format dates with an explicit locale and time zone (`src/lib/format.js` uses Asia/Kolkata).
- Write JavaScript/JSX only.

## Before finishing a change

```bash
npm test        # unit tests
npm run lint
npm run build
npm run smoke   # with `npm run dev` running (or BASE_URL=… SMOKE_PROD=1 against `npm start`)
```
