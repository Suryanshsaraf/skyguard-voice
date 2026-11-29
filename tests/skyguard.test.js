import { describe, expect, it } from "vitest";
import {
  buildPrompt,
  classifyReply,
  distanceKm,
  evaluateStationAnomalies,
  issueFromKeywords,
} from "../src/lib/skyguard.js";
import { getLocalDb } from "../src/lib/localDb.js";

describe("SkyGuard Voice NLU & Classification", () => {
  it("classifies code-switched fault with negated weather accurately", () => {
    const res = classifyReply("pressure sensor kharab hai, baarish nahi hui");
    expect(res.outcome).toBe("fault");
    expect(res.extractedFacts.observedWeather).toMatch(/no rain/i);
    expect(res.extractedFacts.equipmentStatus).toMatch(/sensor/i);
    expect(res.confidence).toBeGreaterThan(0.6);
  });

  it("classifies severe weather across Hindi, Marathi, Tamil, and English", () => {
    expect(classifyReply("हाँ सर, बहुत तेज़ बारिश और हवा है").outcome).toBe("weather");
    expect(classifyReply("खूप पाऊस आणि वारा आहे").outcome).toBe("weather");
    expect(classifyReply("கனமழை மற்றும் பலத்த காற்று").outcome).toBe("weather");
    expect(classifyReply("Heavy rain and strong wind outside").outcome).toBe("weather");
  });

  it("handles spoken digits (ek, do, teen, zero) and DTMF menu keys", () => {
    expect(classifyReply("ek").outcome).toBe("weather");
    expect(classifyReply("do").outcome).toBe("fault");
    expect(classifyReply("teen").outcome).toBe("review");
    expect(classifyReply("zero").isRepeat).toBe(true);
    expect(classifyReply("1", { inputMode: "dtmf" }).outcome).toBe("weather");
    expect(classifyReply("2", { inputMode: "dtmf" }).outcome).toBe("fault");
    expect(classifyReply("3", { inputMode: "dtmf" }).outcome).toBe("review");
    expect(classifyReply("0", { inputMode: "dtmf" }).isRepeat).toBe(true);
  });

  it("routes uncertain or low-confidence responses to human review with confirmation flag", () => {
    const res = classifyReply("pata nahi kuch clear nahi hai");
    expect(res.outcome).toBe("review");
    expect(res.needsConfirmation).toBe(true);
    expect(res.confidence).toBeLessThan(0.65);
  });

  it("extracts maintenance issue categories from keywords", () => {
    expect(issueFromKeywords("solar panel par dhool jami hai")).toBe("solar_panel");
    expect(issueFromKeywords("rain gauge jaam hai")).toBe("rain_gauge");
    expect(issueFromKeywords("humidity sensor kharab hai")).toBe("sensor");
    expect(issueFromKeywords("battery power nahi aa raha")).toBe("battery");
  });

  it("builds dynamic multilingual call prompts with caretaker and station details", () => {
    const prompt = buildPrompt({
      language: "hindi",
      station: { name: "Ratnagiri Coast", caretaker_name: "Ramesh Sawant" },
      anomaly: { parameter: "pressure", value: 998.4, baseline: 1006 },
    });
    expect(prompt.text).toContain("Ramesh");
    expect(prompt.text).toContain("Ratnagiri Coast");
    expect(prompt.text).toContain("998.4");
    expect(prompt.text).toContain("1006");
    expect(prompt.menu).toHaveLength(4);
  });
});

describe("Multi-Method Anomaly Detection & Spatial Comparison", () => {
  const ratnagiri = { id: "s1", code: "RAT-01", name: "Ratnagiri", latitude: 16.99, longitude: 73.31 };
  const pune = { id: "s2", code: "PUN-02", name: "Pune", latitude: 18.52, longitude: 73.85 };

  it("computes haversine distance within 600 km between Ratnagiri and Pune", () => {
    const km = distanceKm(ratnagiri, pune);
    expect(km).toBeGreaterThan(150);
    expect(km).toBeLessThan(250);
  });

  it("flags rolling z-score pressure drop as high severity with nearby station comparison", () => {
    const readings = [
      { id: "r0", pressure: 994.0, temperature: 28.0, humidity: 80, timestamp: "2026-11-29T10:00:00Z" },
      ...Array.from({ length: 24 }, (_, idx) => ({
        id: `r${idx + 1}`,
        pressure: 1006 + (idx % 2 === 0 ? 0.5 : -0.5),
        temperature: 29 + (idx % 2 === 0 ? 0.4 : -0.4),
        humidity: 76 + (idx % 2 === 0 ? 1 : -1),
        timestamp: `2026-11-28T${String(23 - idx).padStart(2, "0")}:00:00Z`,
      })),
    ];
    const latestMap = new Map([
      ["s1", readings[0]],
      ["s2", { pressure: 1007.2, temperature: 27.5, humidity: 64 }],
    ]);
    const found = evaluateStationAnomalies({
      station: ratnagiri,
      readingsNewestFirst: readings,
      stations: [ratnagiri, pune],
      latestByStation: latestMap,
    });
    const pressureFlag = found.find((a) => a.parameter === "pressure");
    expect(pressureFlag).toBeDefined();
    expect(pressureFlag.severity).toBe("high");
    expect(pressureFlag.anomaly_type).toBe("spike_drop");
    expect(pressureFlag.neighbor_note).toContain("1 nearby station");
  });

  it("detects flatline stuck sensors even when value stays near baseline", () => {
    const readings = [
      ...Array.from({ length: 6 }, (_, i) => ({
        id: `f${i}`,
        pressure: 1006.1 + i * 0.1,
        temperature: 29.0 + i * 0.2,
        humidity: 72.0, // stuck identically at 72.0 for 6 hours
      })),
      ...Array.from({ length: 18 }, (_, i) => ({
        id: `n${i}`,
        pressure: 1006 + (i % 3) * 0.4,
        temperature: 29 + (i % 3) * 0.5,
        humidity: 70 + (i % 4) * 1.5,
      })),
    ];
    const found = evaluateStationAnomalies({
      station: ratnagiri,
      readingsNewestFirst: readings,
      stations: [ratnagiri],
      latestByStation: new Map(),
    });
    const stuck = found.find((a) => a.parameter === "humidity" && a.anomaly_type === "flatline");
    expect(stuck).toBeDefined();
    expect(stuck.severity).toBe("medium");
  });

  it("detects gradual calibration drift over 18 hours", () => {
    const readings = [
      ...Array.from({ length: 6 }, (_, i) => ({
        id: `d${i}`,
        pressure: 1006.2 + (i % 2 === 0 ? 0.2 : -0.2),
        temperature: 36.2 + (i % 2 === 0 ? 0.3 : -0.3), // shifted +6.5°C vs older baseline
        humidity: 60 + (i % 2),
      })),
      ...Array.from({ length: 6 }, (_, i) => ({
        id: `m${i}`,
        pressure: 1006.0,
        temperature: 33.0 + (i % 2 === 0 ? 0.4 : -0.4),
        humidity: 60 + (i % 2),
      })),
      ...Array.from({ length: 12 }, (_, i) => ({
        id: `o${i}`,
        pressure: 1006.1,
        temperature: 29.0 + (i % 2 === 0 ? 0.3 : -0.3),
        humidity: 60 + (i % 2),
      })),
    ];
    const found = evaluateStationAnomalies({
      station: ratnagiri,
      readingsNewestFirst: readings,
      stations: [ratnagiri],
      latestByStation: new Map(),
    });
    const drifted = found.find((a) => a.parameter === "temperature");
    expect(drifted).toBeDefined();
  });
});

describe("Local DB Persistence & Seed Guarantees", () => {
  it("seeds 8 stations, 36 readings per station, and INC-2041 / TKT-1082 references", async () => {
    delete globalThis.__SKYGUARD_LOCAL_DB__;
    const db = getLocalDb();
    const stations = await db.entities.Station.list({ limit: 100 });
    expect(stations.items).toHaveLength(8);
    const readings = await db.entities.Reading.filter({ station_id: stations.items[0].id }, { limit: 50 });
    expect(readings.items).toHaveLength(36);
    const incidents = await db.entities.Incident.list({ limit: 20 });
    expect(incidents.items.some((i) => i.reference === "INC-2041")).toBe(true);
    const tickets = await db.entities.Ticket.list({ limit: 20 });
    expect(tickets.items.some((t) => t.reference === "TKT-1082")).toBe(true);
  });
});
