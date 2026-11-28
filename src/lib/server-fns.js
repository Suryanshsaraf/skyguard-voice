import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  ISSUE_LABELS,
  LANGUAGES,
  OUTCOME_COPY,
  PARAMS,
  buildPrompt,
  classifyReply,
  issueFromKeywords,
} from "@/lib/skyguard";
import { pct } from "@/lib/format";

const stamp = () =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );

const distanceKm = (a, b) => {
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

/** Rolling z-score per parameter against the station's own last 24 hours, plus a neighbour check. */
export const detectAnomalies = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ stationId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const stationPage = await db.entities.Station.list({ sort: "code", limit: 100 });
    const stations = stationPage.items || [];
    const targets = data.stationId ? stations.filter((station) => station.id === data.stationId) : stations;

    const latestByStation = new Map();
    for (const station of stations) {
      const page = await db.entities.Reading.filter({ station_id: station.id }, { sort: "-timestamp", limit: 1 });
      latestByStation.set(station.id, (page.items || [])[0] || null);
    }

    const created = [];
    for (const station of targets) {
      const page = await db.entities.Reading.filter({ station_id: station.id }, { sort: "-timestamp", limit: 26 });
      const readings = page.items || [];
      if (readings.length < 6) continue;
      const latest = readings[0];
      const prior = readings.slice(1);

      for (const parameter of ["pressure", "temperature", "humidity"]) {
        const values = prior.map((reading) => Number(reading[parameter])).filter((value) => Number.isFinite(value));
        if (values.length < 4) continue;
        const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
        const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
        const sd = Math.sqrt(variance) || (parameter === "pressure" ? 0.8 : 1.2);
        const value = Number(latest[parameter]);
        if (!Number.isFinite(value)) continue;
        const z = (value - mean) / sd;
        if (Math.abs(z) < 2.5) continue;

        const seen = await db.entities.Anomaly.filter({ reading_id: latest.id, parameter });
        if ((seen.items || []).length > 0) continue;

        const meta = PARAMS[parameter];
        const neighbours = stations.filter((other) => other.id !== station.id && distanceKm(other, station) < 600);
        const nearby = neighbours
          .map((other) => Number(latestByStation.get(other.id)?.[parameter]))
          .filter((near) => Number.isFinite(near));
        const neighbourMean = nearby.length ? nearby.reduce((sum, near) => sum + near, 0) / nearby.length : null;
        const divergence = neighbourMean == null ? null : value - neighbourMean;
        const neighborNote =
          neighbourMean == null
            ? "No neighbouring station within 600 km to compare against."
            : `${nearby.length} nearby station${nearby.length === 1 ? "" : "s"} averaged ${neighbourMean.toFixed(1)} ${meta.unit} (${divergence > 0 ? "+" : ""}${divergence.toFixed(1)} against this site).`;

        const severity = Math.abs(z) >= 3.5 ? "high" : Math.abs(z) >= 3 ? "medium" : "low";
        const anomaly = await db.entities.Anomaly.create({
          station_id: station.id,
          station_code: station.code,
          station_name: station.name,
          reading_id: latest.id,
          detected_at: latest.timestamp || new Date().toISOString(),
          parameter,
          value: Number(value.toFixed(1)),
          baseline: Number(mean.toFixed(1)),
          z_score: Number(z.toFixed(1)),
          severity,
          status: "open",
          neighbor_note: neighborNote,
        });

        await db.entities.Reading.update(latest.id, { anomaly_flag: true, sensor_status: "suspect" });
        await db.entities.Station.update(station.id, { status: "watch" });
        created.push(anomaly);
      }
    }

    return { created: created.length, anomalies: created };
  });

/** Open a voice link to the caretaker: builds the localised script and logs the attempt. */
export const startVoiceCheck = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      stationId: z.string(),
      anomalyId: z.string().optional(),
      language: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const station = await db.entities.Station.get(data.stationId);
    const anomaly = data.anomalyId ? await db.entities.Anomaly.get(data.anomalyId) : null;
    const language = LANGUAGES[data.language] ? data.language : LANGUAGES[station.language] ? station.language : "hindi";
    const script = buildPrompt({ language, station, anomaly });

    const call = await db.entities.CallLog.create({
      station_id: station.id,
      station_code: station.code,
      station_name: station.name,
      anomaly_id: anomaly?.id || "",
      incident_id: "",
      language,
      status: "initiated",
      attempts: 1,
      outcome: "pending",
      turns: [
        `${stamp()} · Dialling ${station.caretaker_name || "caretaker"} at ${station.caretaker_contact || "—"}`,
        `${stamp()} · Prompt (${LANGUAGES[language].label}): ${script.text}`,
      ],
      started_at: new Date().toISOString(),
    });

    return {
      callId: call.id,
      script,
      anomalyId: anomaly?.id || null,
      station: {
        id: station.id,
        code: station.code,
        name: station.name,
        caretaker_name: station.caretaker_name,
        caretaker_contact: station.caretaker_contact,
        language,
      },
    };
  });

/** Parse the caretaker's reply and route it: weather alert, repair ticket, or manual review. */
export const submitVoiceReply = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      callId: z.string(),
      replyText: z.string().min(1).max(500),
      inputMode: z.enum(["voice", "dtmf"]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const call = await db.entities.CallLog.get(data.callId);
    const station = await db.entities.Station.get(call.station_id);
    const anomaly = call.anomaly_id ? await db.entities.Anomaly.get(call.anomaly_id).catch(() => null) : null;

    const result = classifyReply(data.replyText, { inputMode: data.inputMode });
    const language = LANGUAGES[call.language] ? call.language : "hindi";
    const parameter = PARAMS[anomaly?.parameter] || PARAMS.pressure;
    const copy = OUTCOME_COPY[result.outcome];

    const totalIncidents = await db.entities.Incident.count({});
    const reference = `INC-${2041 + totalIncidents}`;
    const category = result.outcome === "weather" ? "weather" : result.outcome === "fault" ? "fault" : "review";
    const status = result.outcome === "review" ? "in_review" : "open";

    const incident = await db.entities.Incident.create({
      reference,
      station_id: station.id,
      station_code: station.code,
      station_name: station.name,
      anomaly_id: anomaly?.id || "",
      detected_at: anomaly?.detected_at || new Date().toISOString(),
      category,
      status,
      title:
        result.outcome === "weather"
          ? `${parameter.label} anomaly confirmed on the ground · ${station.code}`
          : result.outcome === "fault"
            ? `${parameter.label} fault suspected · ${station.code}`
            : `${parameter.label} anomaly needs review · ${station.code}`,
      description: `${copy.title}. ${copy.body}`,
      evidence_text: result.text,
      confidence: result.confidence,
      language,
      input_mode: result.inputMode,
      keywords: result.keywords,
      assigned_to: "",
      timeline: [
        `${stamp()} · Anomaly detected at ${station.code} (${parameter.label}${
          anomaly ? ` ${Number(anomaly.value).toFixed(1)} ${parameter.unit}` : ""
        })`,
        `${stamp()} · Voice call placed in ${LANGUAGES[language].label}`,
        `${stamp()} · Caretaker replied by ${result.inputMode === "dtmf" ? "menu key" : "speech"} · confidence ${pct(result.confidence)}`,
      ],
    });

    let ticket = null;
    if (result.outcome === "fault") {
      const issue = issueFromKeywords(result.text);
      const totalTickets = await db.entities.Ticket.count({});
      ticket = await db.entities.Ticket.create({
        reference: `TKT-${1082 + totalTickets}`,
        station_id: station.id,
        station_code: station.code,
        station_name: station.name,
        incident_id: incident.id,
        issue,
        title: `${ISSUE_LABELS[issue]} — ${station.code} ${station.name}`,
        priority: result.confidence >= 0.7 ? "high" : "medium",
        status: "open",
        assigned_to: "",
        resolution_notes: "",
        opened_at: new Date().toISOString(),
      });
    }

    if (anomaly) {
      await db.entities.Anomaly.update(anomaly.id, {
        status:
          result.outcome === "weather" ? "confirmed_weather" : result.outcome === "fault" ? "confirmed_fault" : "open",
        note: `Caretaker: ${result.text}`,
      });
      if (result.outcome === "fault") {
        if (anomaly.reading_id) {
          await db.entities.Reading.update(anomaly.reading_id, { sensor_status: "quarantined", anomaly_flag: true });
        }
        await db.entities.Reading.updateMany(
          { station_id: station.id, sensor_status: "suspect" },
          { $set: { sensor_status: "quarantined" } },
        );
      }
    }

    await db.entities.Station.update(station.id, {
      status: result.outcome === "weather" ? "alert" : result.outcome === "fault" ? "maintenance" : "watch",
    });

    const transcript = await db.entities.Transcript.create({
      incident_id: incident.id,
      call_id: call.id,
      station_id: station.id,
      station_code: station.code,
      text: result.text,
      language,
      confidence: result.confidence,
      keywords: result.keywords,
      input_mode: result.inputMode,
      channel: "voice-sim",
    });

    const turns = [...(call.turns || []), `${stamp()} · Caretaker: ${result.text}`];
    if (ticket) turns.push(`${stamp()} · Repair ticket ${ticket.reference} opened · reading quarantined`);
    if (result.outcome === "weather") turns.push(`${stamp()} · District officer notified (simulated) · awaiting confirmation`);
    if (result.outcome === "review") turns.push(`${stamp()} · Routed to the manual review queue`);

    await db.entities.CallLog.update(call.id, {
      status: "completed",
      outcome: result.outcome,
      transcript_text: result.text,
      confidence: result.confidence,
      duration_seconds: 28 + (result.text.length % 22),
      turns,
      incident_id: incident.id,
    });

    return {
      outcome: result.outcome,
      confidence: result.confidence,
      asrConfidence: result.asrConfidence,
      keywords: result.keywords,
      title: copy.title,
      body: copy.body,
      summary: `${station.code} ${station.name}: ${copy.title.toLowerCase()} — “${result.text}”`,
      incidentId: incident.id,
      reference: incident.reference,
      ticketId: ticket?.id || null,
      ticketReference: ticket?.reference || null,
      transcriptId: transcript.id,
    };
  });

/** Fallback path: no answer after retries — escalate to the supervisor and log it. */
export const escalateCall = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ callId: z.string(), reason: z.string().max(300).optional() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const call = await db.entities.CallLog.get(data.callId);
    const attempts = (call.attempts || 1) + 1;
    const turns = [
      ...(call.turns || []),
      `${stamp()} · No answer · retrying (attempt ${attempts})`,
      `${stamp()} · Escalated to supervisor · SMS sent to ${call.station_code} caretaker (simulated)`,
    ];
    await db.entities.CallLog.update(call.id, { status: "escalated", attempts, turns });

    let incidentId = call.incident_id;
    let reference = null;
    if (!incidentId) {
      const totalIncidents = await db.entities.Incident.count({});
      reference = `INC-${2041 + totalIncidents}`;
      const incident = await db.entities.Incident.create({
        reference,
        station_id: call.station_id,
        station_code: call.station_code,
        station_name: call.station_name,
        anomaly_id: call.anomaly_id || "",
        detected_at: call.started_at || new Date().toISOString(),
        category: "review",
        status: "in_review",
        title: `Caretaker unreachable · ${call.station_code}`,
        description:
          "Two call attempts went unanswered. The anomaly stays unresolved and is queued for a supervisor callback — no reading is dismissed on silence alone.",
        evidence_text: data.reason || "No answer on two attempts.",
        confidence: 0,
        language: call.language,
        input_mode: "voice",
        keywords: ["no answer", "escalated"],
        assigned_to: "",
        timeline: [...turns, `${stamp()} · Supervisor callback requested`],
      });
      incidentId = incident.id;
      reference = incident.reference;
      await db.entities.CallLog.update(call.id, { incident_id: incident.id });
    }

    return { ok: true, attempts, incidentId, reference };
  });

/** Officer decision: confirm a real event, convert to a fault, close, or reopen. */
export const resolveIncident = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      incidentId: z.string(),
      action: z.enum(["confirm_weather", "confirm_fault", "close", "reopen"]),
      note: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const incident = await db.entities.Incident.get(data.incidentId);
    const timeline = [...(incident.timeline || [])];
    const patch = {};

    if (data.action === "confirm_weather") {
      patch.category = "weather";
      patch.status = "open";
      timeline.push(`${stamp()} · Officer confirmed the reading · district alert issued (simulated)`);
    }

    if (data.action === "confirm_fault") {
      const existing = await db.entities.Ticket.filter({ incident_id: incident.id });
      if (!(existing.items || []).length) {
        const totalTickets = await db.entities.Ticket.count({});
        await db.entities.Ticket.create({
          reference: `TKT-${1082 + totalTickets}`,
          station_id: incident.station_id,
          station_code: incident.station_code,
          station_name: incident.station_name,
          incident_id: incident.id,
          issue: "sensor",
          title: `Sensor inspection — ${incident.station_code} ${incident.station_name}`,
          priority: "high",
          status: "open",
          assigned_to: "",
          resolution_notes: "",
          opened_at: new Date().toISOString(),
        });
      }
      if (incident.anomaly_id) {
        await db.entities.Anomaly.update(incident.anomaly_id, { status: "confirmed_fault" }).catch(() => null);
      }
      await db.entities.Reading.updateMany(
        { station_id: incident.station_id, sensor_status: "suspect" },
        { $set: { sensor_status: "quarantined" } },
      );
      await db.entities.Station.update(incident.station_id, { status: "maintenance" });
      patch.category = "fault";
      patch.status = "closed";
      timeline.push(`${stamp()} · Marked as equipment fault · reading quarantined · repair ticket queued`);
    }

    if (data.action === "close") {
      patch.status = "closed";
      timeline.push(`${stamp()} · Incident closed${data.note ? ` · ${data.note}` : ""}`);
    }

    if (data.action === "reopen") {
      patch.status = "in_review";
      timeline.push(`${stamp()} · Reopened for review${data.note ? ` · ${data.note}` : ""}`);
    }

    if (data.note) patch.resolution_note = data.note;
    patch.timeline = timeline;

    return await db.entities.Incident.update(incident.id, patch);
  });

/** Maintenance queue: assign or resolve a repair ticket. */
export const updateTicket = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      ticketId: z.string(),
      status: z.enum(["open", "assigned", "resolved"]),
      notes: z.string().max(600).optional(),
      assignedTo: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const ticket = await db.entities.Ticket.get(data.ticketId);
    const patch = { status: data.status };
    if (data.notes !== undefined) patch.resolution_notes = data.notes;
    if (data.assignedTo !== undefined) patch.assigned_to = data.assignedTo;

    const updated = await db.entities.Ticket.update(ticket.id, patch);

    if (data.status === "resolved") {
      await db.entities.Station.update(ticket.station_id, { status: "normal" }).catch(() => null);
      if (ticket.incident_id) {
        const incident = await db.entities.Incident.get(ticket.incident_id).catch(() => null);
        if (incident) {
          await db.entities.Incident.update(incident.id, {
            status: "closed",
            timeline: [
              ...(incident.timeline || []),
              `${stamp()} · ${ticket.reference} resolved${data.notes ? ` · ${data.notes}` : ""}`,
            ],
          });
        }
      }
    }

    return updated;
  });