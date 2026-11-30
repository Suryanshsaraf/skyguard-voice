/**
 * Business logic for every SkyGuard workflow, as plain async functions.
 * Each takes a database handle (`db`, the entity API from src/lib/db), the validated input and the
 * actor's display name. src/lib/server-fns.js wraps these in server functions; tests call them directly.
 */
import {
  DEFAULT_DETECTION_CONFIG,
  ISSUE_LABELS,
  LANGUAGES,
  OUTCOME_COPY,
  PARAMS,
  buildPrompt,
  classifyReply,
  evaluateStationAnomalies,
  issueFromKeywords,
} from "@/lib/skyguard";
import { pct } from "@/lib/format";

const stamp = () =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );

export async function getConfig(db) {
  try {
    const page = await db.entities.Settings.list({ limit: 1 });
    return { ...DEFAULT_DETECTION_CONFIG, ...((page.items || [])[0] || {}) };
  } catch {
    return DEFAULT_DETECTION_CONFIG;
  }
}

export async function logAudit(db, { actor, action, target, detail }) {
  try {
    await db.entities.AuditLog.create({
      timestamp: new Date().toISOString(),
      actor: actor || "System",
      action,
      target,
      detail,
    });
  } catch {
    // Non-blocking audit log fallback if entity not present
  }
}

/** Multi-method anomaly detector: 24h rolling z-score + flatline + drift + ML score + 600km neighbour check. */
export async function detectAnomalies(db, data, actor) {
  const config = await getConfig(db);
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
    const page = await db.entities.Reading.filter({ station_id: station.id }, { sort: "-timestamp", limit: 28 });
    const readings = page.items || [];
    const candidates = evaluateStationAnomalies({
      station,
      readingsNewestFirst: readings,
      stations,
      latestByStation,
      config,
    });

    for (const candidate of candidates) {
      const seen = await db.entities.Anomaly.filter({
        reading_id: candidate.reading_id,
        parameter: candidate.parameter,
      });
      if ((seen.items || []).length > 0) continue;

      const anomaly = await db.entities.Anomaly.create(candidate);
      await db.entities.Reading.update(candidate.reading_id, { anomaly_flag: true, sensor_status: "suspect" });
      await db.entities.Station.update(station.id, { status: "watch" });
      await logAudit(db, {
        actor: actor || "ML Detector",
        action: "ANOMALY_FLAGGED",
        target: `${station.code} · ${candidate.parameter}`,
        detail: `${candidate.anomaly_type} detected (${candidate.value}, z=${candidate.z_score}, ML=${candidate.ml_score}).`,
      });
      created.push(anomaly);
    }
  }

  return { created: created.length, anomalies: created };
}

/** Demo simulator: inject a realistic storm drop, spike, flatline, or drift reading. */
export async function injectDemoReading(db, data, actor) {
  const station = await db.entities.Station.get(data.stationId);
  const page = await db.entities.Reading.filter({ station_id: station.id }, { sort: "-timestamp", limit: 10 });
  const recent = page.items || [];
  const latest = recent[0] || { temperature: 29, pressure: 1007, humidity: 74, rainfall: 0 };
  const now = Date.now();

  if (data.scenario === "flatline") {
    // Write 6 identical stuck humidity readings
    const frozen = Number(latest.humidity || 74);
    for (let i = 5; i >= 0; i--) {
      await db.entities.Reading.create({
        station_id: station.id,
        timestamp: new Date(now + (6 - i) * 60000).toISOString(),
        temperature: Number(latest.temperature || 29),
        pressure: Number(latest.pressure || 1007),
        humidity: frozen,
        rainfall: 0,
        anomaly_flag: false,
        sensor_status: "ok",
      });
    }
  } else if (data.scenario === "drift") {
    // Shift recent readings gradually upward so 6h mean diverges from 24h baseline
    for (let i = 5; i >= 0; i--) {
      await db.entities.Reading.create({
        station_id: station.id,
        timestamp: new Date(now + (6 - i) * 60000).toISOString(),
        temperature: Number((Number(latest.temperature || 29) + 6.5).toFixed(1)),
        pressure: Number(latest.pressure || 1007),
        humidity: Number(latest.humidity || 74),
        rainfall: 0,
        anomaly_flag: false,
        sensor_status: "ok",
      });
    }
  } else if (data.scenario === "cyclone_drop") {
    await db.entities.Reading.create({
      station_id: station.id,
      timestamp: new Date(now + 60000).toISOString(),
      temperature: Number((Number(latest.temperature || 29) - 2.2).toFixed(1)),
      pressure: 994.6,
      humidity: 95.0,
      rainfall: 24.0,
      anomaly_flag: false,
      sensor_status: "ok",
    });
  } else {
    await db.entities.Reading.create({
      station_id: station.id,
      timestamp: new Date(now + 60000).toISOString(),
      temperature: 53.4,
      pressure: Number(latest.pressure || 1007),
      humidity: Number(latest.humidity || 74),
      rainfall: 0,
      anomaly_flag: false,
      sensor_status: "ok",
    });
  }

  await logAudit(db, {
    actor: actor || "Demo Simulator",
    action: "DEMO_READING_INJECTED",
    target: station.code,
    detail: `Simulated ${data.scenario.replace(/_/g, " ")} reading injected for live triage.`,
  });

  return { ok: true, stationCode: station.code, scenario: data.scenario };
}

/** Open a voice link to the caretaker: builds the localised script and logs the attempt. */
export async function startVoiceCheck(db, data) {
  const station = await db.entities.Station.get(data.stationId);
  const anomaly = data.anomalyId ? await db.entities.Anomaly.get(data.anomalyId).catch(() => null) : null;
  const language = LANGUAGES[data.language] ? data.language : LANGUAGES[station.language] ? station.language : "hindi";
  const script = buildPrompt({ language, station, anomaly });

  const call = await db.entities.CallLog.create({
    station_id: station.id,
    station_code: station.code,
    station_name: station.name,
    anomaly_id: anomaly?.id || "",
    incident_id: data.incidentId || "",
    language,
    status: "initiated",
    attempts: 1,
    outcome: "pending",
    prompt_text: script.text,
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
    incidentId: data.incidentId || null,
    station: {
      id: station.id,
      code: station.code,
      name: station.name,
      caretaker_name: station.caretaker_name,
      caretaker_contact: station.caretaker_contact,
      language,
    },
  };
}

/** Parse the caretaker's reply and route it: repeat, weather alert, repair ticket, or manual review. */
export async function submitVoiceReply(db, data, actor) {
  const config = await getConfig(db);
  const call = await db.entities.CallLog.get(data.callId);
  const station = await db.entities.Station.get(call.station_id);
  const anomaly = call.anomaly_id ? await db.entities.Anomaly.get(call.anomaly_id).catch(() => null) : null;
  const language = LANGUAGES[call.language] ? call.language : "hindi";

  const result = classifyReply(data.replyText, {
    inputMode: data.inputMode,
    confidenceCutoff: config.confidenceReviewCutoff,
  });

  // Handle 0 / Repeat without closing the call
  if (result.isRepeat || result.outcome === "repeat") {
    const script = buildPrompt({ language, station, anomaly });
    const turns = [
      ...(call.turns || []),
      `${stamp()} · Caretaker requested repeat (${data.replyText})`,
      `${stamp()} · Replaying prompt (${LANGUAGES[language].label})`,
    ];
    await db.entities.CallLog.update(call.id, { turns });
    return { repeated: true, script, turns };
  }

  const parameter = PARAMS[anomaly?.parameter] || PARAMS.pressure;
  const copy = OUTCOME_COPY[result.outcome];

  // If attaching to an existing incident (multi-caretaker comparison), append rather than duplicating
  let incident = call.incident_id ? await db.entities.Incident.get(call.incident_id).catch(() => null) : null;
  if (incident) {
    const updatedTimeline = [
      ...(incident.timeline || []),
      `${stamp()} · Follow-up call (${LANGUAGES[language].label}) · ${result.outcome} (${pct(result.confidence)}): “${result.text}”`,
    ];
    incident = await db.entities.Incident.update(incident.id, { timeline: updatedTimeline });
  } else {
    const category = result.outcome === "weather" ? "weather" : result.outcome === "fault" ? "fault" : "review";
    const status = result.outcome === "review" ? "in_review" : "open";

    // The database assigns the INC- reference (a sequence), so concurrent calls never collide.
    incident = await db.entities.Incident.create({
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
      extracted_facts: result.extractedFacts,
      assigned_to: "",
      timeline: [
        `${stamp()} · Anomaly detected at ${station.code} (${parameter.label}${
          anomaly ? ` ${Number(anomaly.value).toFixed(1)} ${parameter.unit}` : ""
        })`,
        `${stamp()} · Voice call placed in ${LANGUAGES[language].label}`,
        `${stamp()} · Caretaker replied by ${result.inputMode === "dtmf" ? "menu key" : "speech"} · confidence ${pct(result.confidence)}`,
      ],
    });
  }

  let ticket = null;
  if (result.outcome === "fault") {
    const existingTickets = await db.entities.Ticket.filter({ incident_id: incident.id });
    if ((existingTickets.items || []).length === 0) {
      const issue = issueFromKeywords(result.text);
      // The database assigns the TKT- reference.
      ticket = await db.entities.Ticket.create({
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
  }

  if (anomaly) {
    await db.entities.Anomaly.update(anomaly.id, {
      status: result.outcome === "weather" ? "confirmed_weather" : result.outcome === "fault" ? "confirmed_fault" : "open",
      note: `Caretaker: ${result.text}`,
    });
    if (result.outcome === "fault" && config.autoQuarantineOnFault) {
      if (anomaly.reading_id) {
        await db.entities.Reading.update(anomaly.reading_id, { sensor_status: "quarantined", anomaly_flag: true });
      }
      await db.entities.Reading.updateMany(
        { station_id: station.id, sensor_status: "suspect" },
        { $set: { sensor_status: "quarantined" } },
      );
      await logAudit(db, {
        actor: actor || "Voice Pipeline",
        action: "READING_QUARANTINED",
        target: `${station.code} · ${incident.reference}`,
        detail: `Suspect readings quarantined under QC policy after fault evidence (“${result.text}”). Raw readings preserved.`,
      });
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
    extracted_facts: result.extractedFacts,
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

  await logAudit(db, {
    actor: actor || "Voice Pipeline",
    action: `CALL_CLASSIFIED_${result.outcome.toUpperCase()}`,
    target: `${station.code} · ${incident.reference}`,
    detail: `Classified as ${result.outcome} (${pct(result.confidence)} confidence).`,
  });

  return {
    repeated: false,
    outcome: result.outcome,
    confidence: result.confidence,
    asrConfidence: result.asrConfidence,
    needsConfirmation: result.needsConfirmation && !data.confirmedLowConfidence,
    extractedFacts: result.extractedFacts,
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
}

/** Allow operator/officer to correct a noisy transcript manually and reclassify safely. */
export async function correctTranscript(db, data, actor) {
  const config = await getConfig(db);
  const incident = await db.entities.Incident.get(data.incidentId);
  const result = classifyReply(data.correctedText, { confidenceCutoff: config.confidenceReviewCutoff });

  if (data.transcriptId) {
    await db.entities.Transcript.update(data.transcriptId, {
      text: data.correctedText.trim(),
      confidence: result.confidence,
      keywords: result.keywords,
      extracted_facts: result.extractedFacts,
    }).catch(() => null);
  }

  const category = result.outcome === "weather" ? "weather" : result.outcome === "fault" ? "fault" : "review";
  const updated = await db.entities.Incident.update(incident.id, {
    evidence_text: data.correctedText.trim(),
    confidence: result.confidence,
    keywords: result.keywords,
    extracted_facts: result.extractedFacts,
    category,
    timeline: [
      ...(incident.timeline || []),
      `${stamp()} · Transcript corrected by ${actor || "Operator"} → ${category} (${pct(result.confidence)})`,
    ],
  });

  await logAudit(db, {
    actor: actor || "Operator",
    action: "TRANSCRIPT_CORRECTED",
    target: incident.reference,
    detail: `Transcript manually updated to “${data.correctedText.trim()}” (reclassified: ${category}).`,
  });

  return updated;
}

/** Fallback path: no answer after max 2 attempts — escalate to the supervisor and log it. */
export async function escalateCall(db, data, actor) {
  const config = await getConfig(db);
  const call = await db.entities.CallLog.get(data.callId);
  const attempts = Math.min(config.maxCallAttempts || 2, (call.attempts || 1) + 1);
  const turns = [
    ...(call.turns || []),
    `${stamp()} · No answer on attempt 1 · retrying (attempt ${attempts} of ${config.maxCallAttempts || 2})`,
    `${stamp()} · Still unanswered · escalated to supervisor & SMS alert queued (anomaly kept open)`,
  ];
  await db.entities.CallLog.update(call.id, { status: "escalated", attempts, turns });

  let incidentId = call.incident_id;
  let reference = null;
  if (!incidentId) {
    const incident = await db.entities.Incident.create({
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

  await logAudit(db, {
    actor: actor || "Voice Pipeline",
    action: "CALL_ESCALATED",
    target: `${call.station_code} · ${reference || call.id}`,
    detail: `Unanswered after ${attempts} attempts; escalated to supervisor without dismissing anomaly.`,
  });

  return { ok: true, attempts, incidentId, reference };
}

/** Officer decision: confirm a real event, convert to a fault, close, or reopen. */
export async function resolveIncident(db, data, actor) {
  const incident = await db.entities.Incident.get(data.incidentId);
  const timeline = [...(incident.timeline || [])];
  const patch = {};
  const who = actor || "District Officer";

  if (data.action === "confirm_weather") {
    patch.category = "weather";
    patch.status = "open";
    timeline.push(`${stamp()} · ${who} confirmed the reading · district alert issued (simulated)`);
    await logAudit(db, {
      actor: who,
      action: "OFFICER_CONFIRMED_WEATHER",
      target: incident.reference,
      detail: data.note || "Human officer approved weather alert after reviewing caretaker evidence.",
    });
  }

  if (data.action === "confirm_fault") {
    const existing = await db.entities.Ticket.filter({ incident_id: incident.id });
    if (!(existing.items || []).length) {
      await db.entities.Ticket.create({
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
    timeline.push(`${stamp()} · ${who} marked as equipment fault · reading quarantined · repair ticket queued`);
    await logAudit(db, {
      actor: who,
      action: "OFFICER_CONFIRMED_FAULT",
      target: incident.reference,
      detail: data.note || "Marked as equipment fault; readings quarantined and repair ticket opened.",
    });
  }

  if (data.action === "close") {
    patch.status = "closed";
    timeline.push(`${stamp()} · Incident closed by ${who}${data.note ? ` · ${data.note}` : ""}`);
    await logAudit(db, { actor: who, action: "INCIDENT_CLOSED", target: incident.reference, detail: data.note || "Closed." });
  }

  if (data.action === "reopen") {
    patch.status = "in_review";
    timeline.push(`${stamp()} · Reopened for review by ${who}${data.note ? ` · ${data.note}` : ""}`);
    await logAudit(db, { actor: who, action: "INCIDENT_REOPENED", target: incident.reference, detail: data.note || "Reopened for review." });
  }

  if (data.note) patch.resolution_note = data.note;
  patch.timeline = timeline;

  return await db.entities.Incident.update(incident.id, patch);
}

/** Maintenance queue: assign or resolve a repair ticket (supports voice repair notes). */
export async function updateTicket(db, data, actor) {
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
    await logAudit(db, {
      actor: actor || data.assignedTo || "Field Technician",
      action: "TICKET_RESOLVED",
      target: `${ticket.reference} · ${ticket.station_code}`,
      detail: data.notes || "Maintenance completed and station restored to normal.",
    });
  }

  return updated;
}

/** Admin: save detection & QC thresholds. */
export async function saveDetectionSettings(db, data, actor) {
  const page = await db.entities.Settings.list({ limit: 1 });
  const existing = (page.items || [])[0];
  const payload = { ...data, updated_at: new Date().toISOString() };
  const saved = existing
    ? await db.entities.Settings.update(existing.id, payload)
    : await db.entities.Settings.create(payload);

  await logAudit(db, {
    actor: actor || "Network Admin",
    action: "SETTINGS_UPDATED",
    target: "Detection & QC Policy",
    detail: `z>=${data.zThreshold}, med>=${data.mediumThreshold}, high>=${data.highThreshold}, radius=${data.neighborRadiusKm}km, autoQuarantine=${data.autoQuarantineOnFault}.`,
  });
  return saved;
}

/** Admin: update station caretaker / language / status or create a station. */
export async function saveStation(db, data, actor) {
  const { id, ...fields } = data;
  const saved = id ? await db.entities.Station.update(id, fields) : await db.entities.Station.create(fields);

  await logAudit(db, {
    actor: actor || "Network Admin",
    action: id ? "STATION_UPDATED" : "STATION_CREATED",
    target: `${saved.code} · ${saved.name}`,
    detail: `Caretaker: ${saved.caretaker_name} (${saved.language}), status: ${saved.status}.`,
  });
  return saved;
}
