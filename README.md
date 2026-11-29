# SkyGuard Voice

**SkyGuard Voice** is a voice-first weather anomaly triage platform for India's Automatic Weather Stations (AWS). It combines multi-method anomaly detection with multilingual voice verification from local caretakers and voice-driven ticket closure by field technicians to separate genuine extreme weather from faulty sensors.

> **Demo Notice:** Simulated station telemetry, voice telephony (Web Speech synthesis/recognition with text & DTMF fallback), and local demo data in this prototype are for demonstration—not live IMD feeds.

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
   - Configure detection thresholds, 600 km radius, QC quarantine policy, station/caretaker registry, and inspect the immutable `AuditLog`.

## Local Quickstart (No Paid APIs Required)

```bash
npm install --legacy-peer-deps
npm run dev      # starts local app + built-in in-memory demo DB at http://localhost:5173
```

Open **http://localhost:5173/login** and pick any role under **Local Demo Mode** (*Network Admin*, *District Officer*, *Field Technician*, or *Station Caretaker*).

## Tests, Lint & Build

```bash
npm test         # Vitest suite (detector, NLU, negation, digits, local DB)
npm run lint     # ESLint check
npm run build    # Production build -> dist/client + dist/server
```
