import { beforeEach, describe, expect, it } from "vitest";
import * as services from "../src/lib/services.js";
import { getLocalDb } from "../src/lib/localDb.js";

// Every workflow, run against the in-memory database with fresh seed data per test.
let db;
beforeEach(() => {
  delete globalThis.__SKYGUARD_LOCAL_DB__;
  db = getLocalDb();
});

const all = async (entity, query = {}) => (await db.entities[entity].filter(query, { limit: 1000 })).items;
const auditActions = async () => (await all("AuditLog")).map((log) => log.action);

describe("Detection workflows", () => {
  it("injects a cyclone drop and flags a high-severity pressure anomaly", async () => {
    const injected = await services.injectDemoReading(db, { stationId: "stn-pun", scenario: "cyclone_drop" }, "Tester");
    expect(injected).toMatchObject({ ok: true, stationCode: "PUN-02" });

    const result = await services.detectAnomalies(db, { stationId: "stn-pun" }, "Tester");
    const pressure = result.anomalies.find((a) => a.parameter === "pressure");
    expect(pressure).toMatchObject({ station_id: "stn-pun", anomaly_type: "spike_drop", severity: "high", status: "open" });

    const reading = await db.entities.Reading.get(pressure.reading_id);
    expect(reading.sensor_status).toBe("suspect");
    expect((await db.entities.Station.get("stn-pun")).status).toBe("watch");
    expect(await auditActions()).toContain("ANOMALY_FLAGGED");
  });

  it("does not flag the same reading twice", async () => {
    await services.injectDemoReading(db, { stationId: "stn-pun", scenario: "temp_spike" });
    const first = await services.detectAnomalies(db, { stationId: "stn-pun" });
    const second = await services.detectAnomalies(db, { stationId: "stn-pun" });
    expect(first.created).toBeGreaterThan(0);
    expect(first.anomalies.some((a) => a.parameter === "temperature")).toBe(true);
    expect(second.created).toBe(0);
  });

  it("detects a flatline scenario", async () => {
    await services.injectDemoReading(db, { stationId: "stn-bhj", scenario: "flatline" });
    const result = await services.detectAnomalies(db, { stationId: "stn-bhj" });
    expect(result.anomalies.some((a) => a.anomaly_type === "flatline")).toBe(true);
  });
});

describe("Voice check workflows", () => {
  it("starts a call with the station's language prompt", async () => {
    const call = await services.startVoiceCheck(db, { stationId: "stn-rat", anomalyId: "anom-1", language: "marathi" });
    expect(call.script.language).toBe("marathi");
    expect(call.script.text).toContain("Ramesh");
    const log = await db.entities.CallLog.get(call.callId);
    expect(log).toMatchObject({ status: "initiated", outcome: "pending", anomaly_id: "anom-1" });
  });

  it("repeats the prompt on key 0 without closing the call", async () => {
    const call = await services.startVoiceCheck(db, { stationId: "stn-rat", anomalyId: "anom-1" });
    const reply = await services.submitVoiceReply(db, { callId: call.callId, replyText: "0", inputMode: "dtmf" });
    expect(reply.repeated).toBe(true);
    expect((await db.entities.CallLog.get(call.callId)).status).toBe("initiated");
  });

  it("routes a fault reply to an incident, a ticket and quarantine", async () => {
    const call = await services.startVoiceCheck(db, { stationId: "stn-rat", anomalyId: "anom-1" });
    const reply = await services.submitVoiceReply(db, {
      callId: call.callId,
      replyText: "pressure sensor kharab hai, baarish nahi hui",
    });
    expect(reply.outcome).toBe("fault");
    expect(reply.ticketReference).toMatch(/^TKT-\d+$/);

    const incident = await db.entities.Incident.get(reply.incidentId);
    expect(incident).toMatchObject({ category: "fault", status: "open", station_id: "stn-rat" });
    expect((await db.entities.Anomaly.get("anom-1")).status).toBe("confirmed_fault");
    expect((await db.entities.Reading.get("rd-stn-rat-36")).sensor_status).toBe("quarantined");
    expect((await db.entities.Station.get("stn-rat")).status).toBe("maintenance");
    expect(await all("Transcript", { incident_id: incident.id })).toHaveLength(1);
    expect((await db.entities.CallLog.get(call.callId)).status).toBe("completed");
    expect(await auditActions()).toEqual(expect.arrayContaining(["READING_QUARANTINED", "CALL_CLASSIFIED_FAULT"]));
  });

  it("routes a weather reply to an officer alert without a ticket", async () => {
    const call = await services.startVoiceCheck(db, { stationId: "stn-rat", anomalyId: "anom-1" });
    const reply = await services.submitVoiceReply(db, { callId: call.callId, replyText: "heavy rain and strong wind, trees falling" });
    expect(reply.outcome).toBe("weather");
    expect(reply.ticketReference).toBeNull();
    expect((await db.entities.Station.get("stn-rat")).status).toBe("alert");
    expect((await db.entities.Anomaly.get("anom-1")).status).toBe("confirmed_weather");
  });

  it("sends an unclear reply to review", async () => {
    const call = await services.startVoiceCheck(db, { stationId: "stn-rat" });
    const reply = await services.submitVoiceReply(db, { callId: call.callId, replyText: "3", inputMode: "dtmf" });
    expect(reply.outcome).toBe("review");
    expect((await db.entities.Incident.get(reply.incidentId)).status).toBe("in_review");
  });

  it("appends a follow-up call to the existing incident", async () => {
    const before = (await all("Incident")).length;
    const call = await services.startVoiceCheck(db, { stationId: "stn-che", incidentId: "inc-1" });
    const reply = await services.submitVoiceReply(db, { callId: call.callId, replyText: "1", inputMode: "dtmf" });
    expect(reply.incidentId).toBe("inc-1");
    expect((await all("Incident")).length).toBe(before);
    const incident = await db.entities.Incident.get("inc-1");
    expect(incident.timeline.at(-1)).toContain("Follow-up call");
  });

  it("escalates an unanswered call into a review incident", async () => {
    const call = await services.startVoiceCheck(db, { stationId: "stn-thj" });
    const result = await services.escalateCall(db, { callId: call.callId });
    expect(result.attempts).toBe(2);
    expect((await db.entities.CallLog.get(call.callId)).status).toBe("escalated");
    expect(await db.entities.Incident.get(result.incidentId)).toMatchObject({ category: "review", status: "in_review" });
  });

  it("reclassifies an incident when its transcript is corrected", async () => {
    const updated = await services.correctTranscript(db, {
      incidentId: "inc-2",
      transcriptId: "tr-2",
      correctedText: "heavy rain and strong wind, trees falling",
    });
    expect(updated.category).toBe("weather");
    expect((await db.entities.Transcript.get("tr-2")).text).toContain("heavy rain");
    expect(await auditActions()).toContain("TRANSCRIPT_CORRECTED");
  });
});

describe("Officer, ticket and admin workflows", () => {
  it("applies each officer decision", async () => {
    expect((await services.resolveIncident(db, { incidentId: "inc-1", action: "confirm_weather" })).category).toBe("weather");
    expect((await services.resolveIncident(db, { incidentId: "inc-1", action: "close", note: "done" })).status).toBe("closed");
    expect((await services.resolveIncident(db, { incidentId: "inc-1", action: "reopen" })).status).toBe("in_review");

    const fault = await services.resolveIncident(db, { incidentId: "inc-1", action: "confirm_fault" });
    expect(fault.category).toBe("fault");
    expect(await all("Ticket", { incident_id: "inc-1" })).toHaveLength(1);
    expect((await db.entities.Station.get("stn-che")).status).toBe("maintenance");
  });

  it("assigns and resolves a ticket, restoring the station and closing the incident", async () => {
    const assigned = await services.updateTicket(db, { ticketId: "tkt-1", status: "assigned", assignedTo: "Vikram Patel" });
    expect(assigned).toMatchObject({ status: "assigned", assigned_to: "Vikram Patel" });

    await services.updateTicket(db, { ticketId: "tkt-1", status: "resolved", notes: "Thermistor replaced" });
    expect((await db.entities.Ticket.get("tkt-1")).resolution_notes).toBe("Thermistor replaced");
    expect((await db.entities.Station.get("stn-var")).status).toBe("normal");
    expect((await db.entities.Incident.get("inc-2")).status).toBe("closed");
    expect(await auditActions()).toContain("TICKET_RESOLVED");
  });

  it("saves detection settings that the detector then uses", async () => {
    await services.saveDetectionSettings(db, {
      zThreshold: 3,
      mediumThreshold: 3.5,
      highThreshold: 4,
      neighborRadiusKm: 500,
      confidenceReviewCutoff: 0.7,
      autoQuarantineOnFault: false,
    });
    const config = await services.getConfig(db);
    expect(config).toMatchObject({ zThreshold: 3, neighborRadiusKm: 500, autoQuarantineOnFault: false });
  });

  it("creates and updates a station", async () => {
    const station = {
      code: "JAI-09",
      name: "Jaipur Fort",
      district: "Jaipur, Rajasthan",
      latitude: 26.9,
      longitude: 75.8,
      caretaker_name: "Anil Meena",
      caretaker_contact: "+91 90000 00000",
      language: "hindi",
      status: "normal",
    };
    const created = await services.saveStation(db, station);
    expect(created.id).toBeTruthy();
    const updated = await services.saveStation(db, { ...station, id: created.id, status: "watch" });
    expect(updated.status).toBe("watch");
    expect(await auditActions()).toEqual(expect.arrayContaining(["STATION_CREATED", "STATION_UPDATED"]));
  });
});
