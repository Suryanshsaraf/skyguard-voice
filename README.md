# SkyGuard Voice

**SkyGuard Voice** is a voice-first weather anomaly triage platform for India's Automatic Weather Stations (AWS). It combines statistical anomaly detection with multilingual voice verification from local station caretakers to distinguish genuine extreme weather from faulty temperature, pressure, humidity, and rainfall sensors.

> **Demo Notice:** Simulated station readings, anomalies, telephony (Web Speech synthesis/recognition with text fallback), and voice events in this prototype are demo data—not live IMD feeds.

## How It Works

1. **Anomaly Detection:** Compares new hourly readings against a 24-hour baseline using configurable z-score thresholds (`≥ 2.5` flagged; severity: Low `< 3`, Medium `3–3.5`, High `≥ 3.5`) and cross-checks nearby stations within a configurable `600 km` radius, preventing duplicate alerts per station/parameter/timestamp.
2. **Voice Verification:** Queues flagged stations (`Watch` status) and calls the station caretaker in their preferred language (**Hindi**, **Marathi**, **Tamil**, or **English**). Supports spoken numbers (`1`–`3`, `0`, `ek`/`do`), DTMF-style input, natural code-switched speech, and text fallback.
3. **Human-in-the-Loop Triage:**
   - **Weather evidence** → creates an **Incident** (`INC-2041+`) for District Officer review.
   - **Possible equipment fault** → creates an **Incident** and linked **Maintenance Ticket** (`TKT-1082+`).
   - **Uncertain / low-confidence / unanswered** → routes to human review or retries (max 2 attempts before escalating); never auto-dismisses anomalies, confirms cyclones, or triggers public warnings without human approval. Original sensor readings are always preserved.

## User Roles

- **Network Admin:** Manages stations, caretaker contacts, languages, detection thresholds, and users.
- **District Officer:** Reviews anomalies, transcripts, and nearby-station comparisons; reopens/reclassifies incidents.
- **Field Technician:** Manages maintenance tickets, records repair notes, and closes resolved tasks.
- **Caretaker:** Local resident/farmer/teacher providing ground-level observations via simple voice prompts.

## Screens

- **Overview:** Live counters for stations, anomalies, active incidents, and pending tickets.
- **India Map:** Interactive coordinate plot of all eight demo stations with status-based colours.
- **Station Details:** Sensor charts, anomaly markers, caretaker info, and event timeline.
- **Voice Console:** Place simulated calls, replay prompts, inspect transcripts, confidence scores, and call logs.
- **Incidents Board:** Filterable weather/fault/review queue with officer actions.
- **Maintenance Queue:** Technician assignment, progress updates, and ticket closure.

## Tech Stack & Data Model

- **Frontend / Full-Stack:** [TanStack Start](https://tanstack.com/start) (React 19), Tailwind CSS, Radix UI, Base44 SDK
- **Runtime:** Cloudflare Workers via `@cloudflare/vite-plugin`
- **Entities (`base44/entities/`):** `Station`, `Reading`, `Anomaly`, `CallLog`, `Transcript`, `Incident`, `Ticket`, `User`

## Local Setup

```bash
npm ci
base44 login   # one-time per machine
base44 link    # one-time per clone
base44 dev     # run local backend + app
```

## Build & Deploy

```bash
npm run build  # -> dist/client + dist/server
base44 deploy
```
