import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import * as services from "../src/lib/services.js";
import { getLocalDb } from "../src/lib/localDb.js";
import { TABLES, parseSort, toRow } from "../src/lib/db/supabase.js";

const migration = readFileSync(new URL("../supabase/migrations/0001_init.sql", import.meta.url), "utf8");
const seed = readFileSync(new URL("../supabase/seed.sql", import.meta.url), "utf8");

/** Column names per table, read from the CREATE TABLE statements in the migration. */
function columnsByTable(sql) {
  const tables = {};
  for (const match of sql.matchAll(/create table (\w+) \(([\s\S]*?)\n\);/g)) {
    const [, table, body] = match;
    tables[table] = body
      .split("\n")
      .map((line) => line.trim().match(/^"?([A-Za-z_]+)"?\s+(text|double|integer|boolean|timestamptz|jsonb)/)?.[1])
      .filter(Boolean);
  }
  return tables;
}

const schema = columnsByTable(migration);

describe("Supabase adapter helpers", () => {
  it("turns empty foreign keys into null and leaves other values alone", () => {
    expect(toRow({ anomaly_id: "", incident_id: "inc-1", title: "", attempts: 0 })).toEqual({
      anomaly_id: null,
      incident_id: "inc-1",
      title: "",
      attempts: 0,
    });
  });

  it("parses sort strings", () => {
    expect(parseSort("-detected_at")).toEqual({ column: "detected_at", ascending: false });
    expect(parseSort("code")).toEqual({ column: "code", ascending: true });
    expect(parseSort(undefined)).toBeNull();
  });
});

describe("Supabase schema", () => {
  it("has a table for every entity the app uses", () => {
    for (const table of Object.values(TABLES)) expect(Object.keys(schema)).toContain(table);
  });

  it("makes the audit log append-only and locks tables behind Row-Level Security", () => {
    expect(migration).toMatch(/before update or delete on audit_log/);
    for (const table of Object.values(TABLES)) {
      expect(migration).toMatch(new RegExp(`alter table ${table}\\s+enable row level security`));
    }
  });

  it("seeds the same records the in-memory demo starts with", async () => {
    delete globalThis.__SKYGUARD_LOCAL_DB__;
    const db = getLocalDb();
    for (const entity of ["Station", "Anomaly", "Incident", "Ticket", "CallLog", "Transcript", "AuditLog"]) {
      const { items } = await db.entities[entity].list({ limit: 1000 });
      for (const item of items) expect(seed, `${entity} ${item.id} missing from seed.sql`).toContain(`'${item.id}'`);
    }
  });

  it("has a column for every field the app writes (no schema drift)", async () => {
    delete globalThis.__SKYGUARD_LOCAL_DB__;
    const db = getLocalDb();

    // Exercise every write path, then compare each stored record's fields with the table's columns.
    await services.injectDemoReading(db, { stationId: "stn-pun", scenario: "cyclone_drop" });
    await services.detectAnomalies(db, {});
    const call = await services.startVoiceCheck(db, { stationId: "stn-rat", anomalyId: "anom-1" });
    await services.submitVoiceReply(db, { callId: call.callId, replyText: "0", inputMode: "dtmf" });
    await services.submitVoiceReply(db, { callId: call.callId, replyText: "pressure sensor kharab hai, baarish nahi hui" });
    const unanswered = await services.startVoiceCheck(db, { stationId: "stn-thj" });
    await services.escalateCall(db, { callId: unanswered.callId });
    await services.correctTranscript(db, { incidentId: "inc-2", transcriptId: "tr-2", correctedText: "heavy rain" });
    await services.resolveIncident(db, { incidentId: "inc-1", action: "confirm_fault", note: "checked" });
    await services.updateTicket(db, { ticketId: "tkt-1", status: "resolved", notes: "fixed", assignedTo: "Vikram" });
    await services.saveDetectionSettings(db, {
      zThreshold: 2.5,
      mediumThreshold: 3,
      highThreshold: 3.5,
      neighborRadiusKm: 600,
      confidenceReviewCutoff: 0.65,
      autoQuarantineOnFault: true,
    });
    await services.saveStation(db, {
      code: "JAI-09",
      name: "Jaipur Fort",
      district: "Jaipur, Rajasthan",
      latitude: 26.9,
      longitude: 75.8,
      caretaker_name: "Anil Meena",
      caretaker_contact: "+91 90000 00000",
      language: "hindi",
      status: "normal",
    });

    for (const [entity, table] of Object.entries(TABLES)) {
      const { items } = await db.entities[entity].list({ limit: 5000 });
      const fields = new Set(items.flatMap((item) => Object.keys(item)));
      for (const field of fields) expect(schema[table], `${table}.${field} is not in the migration`).toContain(field);
    }
  });
});

describe("Reference numbers", () => {
  beforeEach(() => {
    delete globalThis.__SKYGUARD_LOCAL_DB__;
  });

  it("continues after the seeded INC-2042 / TKT-1082", async () => {
    const db = getLocalDb();
    const call = await services.startVoiceCheck(db, { stationId: "stn-rat", anomalyId: "anom-1" });
    const reply = await services.submitVoiceReply(db, { callId: call.callId, replyText: "pressure sensor kharab hai" });
    expect(reply.reference).toBe("INC-2043");
    expect(reply.ticketReference).toBe("TKT-1083");
  });

  it("never reuses a reference after a record is deleted", async () => {
    const db = getLocalDb();
    const first = await services.escalateCall(db, { callId: (await services.startVoiceCheck(db, { stationId: "stn-thj" })).callId });
    await db.entities.Incident.delete(first.incidentId);
    const second = await services.escalateCall(db, { callId: (await services.startVoiceCheck(db, { stationId: "stn-thj" })).callId });
    expect(first.reference).toBe("INC-2043");
    expect(second.reference).toBe("INC-2044");
  });
});
