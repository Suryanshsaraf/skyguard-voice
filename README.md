# SkyGuard Voice

**SkyGuard Voice** is a voice-first weather anomaly triage platform for India's Automatic Weather Stations (AWS). It combines multi-method anomaly detection with multilingual voice verification from local caretakers and voice-driven ticket closure by field technicians to separate genuine extreme weather from faulty sensors.

> **Demo Notice:** Simulated station telemetry, voice telephony (Web Speech synthesis/recognition with text & DTMF fallback), and local demo data in this prototype are for demonstration—not live IMD feeds.
Link for the Demo - https://skyguard-voice.onrender.com/ 

## Key Capabilities

1. **Multi-Method Anomaly Detection:**
   - 24-hour rolling z-score (`|z| ≥ 2.5`; Low `< 3`, Medium `3–3.5`, High `≥ 3.5`)
   - **Flatline / stuck-sensor** detection and **calibration drift** detection
   - **600 km** nearby-station spatial comparison & duplicate anomaly prevention
   - Live **Inject & Detect** demo simulator (`Cyclone drop`, `Temp spike`, `Flatline sensor`, `Sensor drift`)
2. **Voice-First Caretaker Verification:**
   - Calls caretakers in **Hindi**, **Marathi**, **Tamil**, or **English** using station language defaults
   - Supports DTMF keys (`1` Weather, `2` Fault, `3` Not sure, `0` Repeat), spoken digits (`ek`, `do`, `teen`, `zero`), and natural code-switched speech with negation safety (`"pressure sensor kharab hai, baarish nahi hui"` → fault)
   - Live **Voice-to-Action Fact Extraction** (Observed Weather, Equipment Status, Power & Wiring), prompt replay, 2-attempt escalation, manual transcript correction, and multi-call side-by-side comparison
3. **Human-in-the-Loop Triage & Voice Maintenance:**
   - **Weather evidence** → creates Incident (`INC-2041+`) requiring District Officer approval before any public alert
   - **Possible equipment fault** → quarantines suspect readings (raw data always preserved) and opens Ticket (`TKT-1082+`)
   - **Voice Ticket Closure** → Field Technicians can dictate repair notes directly on maintenance tickets
4. **Admin & Quality Control (`/admin`):**
   - Configure detection thresholds, 600 km radius, QC quarantine policy, station/caretaker registry, and inspect the append-only audit log (the database rejects any edit or delete).

## How it fits together

| Part | Technology |
|---|---|
| App (pages + server functions) | TanStack Start (React 19), running on Node.js |
| Database | **Supabase** (Postgres). Without keys, an in-memory demo database is used instead |
| Hosting | **Render** web service (`render.yaml`) |
| Access | **No login.** The console opens directly; "View as" in the header switches the role view |

The browser never talks to Supabase. Pages call the app's server functions (`src/lib/queries.js` for reads, `src/lib/server-fns.js` for actions), and only the server holds the Supabase key.

## Run with Docker

```bash
docker compose up --build   # http://localhost:3000
```

No `.env` file or secret keys are needed. The container uses the in-memory demo database (reset on every restart).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
```

The product landing page opens at `/`; the console starts at `/overview` (the landing page's "Open console" button). `/landing` redirects to `/`.

With no `.env`, the app uses the in-memory demo database (reset on every restart). To use Supabase locally, copy `.env.example` to `.env` and fill in the two keys.

## Set up Supabase (once)

1. Create a project at [supabase.com](https://supabase.com) (region: **Mumbai, ap-south-1**).
2. Open **SQL Editor**, paste and run `supabase/migrations/0001_init.sql` (tables, rules, security).
3. Paste and run `supabase/migrations/0002_grants.sql` (gives the app server access to those tables).
4. Paste and run `supabase/seed.sql` (demo stations, readings, incidents…). It only runs on an empty database.
5. In **Project Settings → API**, copy the **Project URL** and the **service_role** secret key.

## Deploy to Render

1. Push this repository to GitHub.
2. In Render: **New → Blueprint**, pick the repository. Render reads `render.yaml`.
3. When asked, paste `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. After the deploy, open `https://<your-service>.onrender.com/api/health`; it should show `{"ok":true,"db":"supabase"}`.

**Keep it awake (free tiers):** Render's free service sleeps after ~15 idle minutes, and a free Supabase project pauses after ~7 idle days. Point a free uptime monitor (for example UptimeRobot) at `/api/health` every 10–15 minutes to prevent both.

> ⚠ **No login:** anyone with the URL can use the console, including changing settings and stations. Fine for a demo; add access control before real use.

## Tests, lint and build

```bash
npm test         # unit tests: detector, NLU, every workflow, schema checks
npm run lint     # ESLint
npm run build    # production build → dist/client + dist/server
npm start        # production server (needs Supabase keys, or ALLOW_MEMORY_DB=1)
npm run smoke    # HTTP smoke test against a running server (BASE_URL, SMOKE_PROD=1 for npm start)
```
