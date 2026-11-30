// HTTP smoke test: calls the running dev server the way the browser does.
// Usage: start `npm run dev`, then `npm run smoke` (BASE_URL defaults to http://localhost:5173).
import { createHash } from "node:crypto";
import { fromCrossJSON, toJSON } from "seroval";

const BASE_URL = process.env.BASE_URL || "http://localhost:5173";
let failures = 0;

// SMOKE_PROD=1 targets a production build (`npm start`), where TanStack names each server function
// sha256("<file>--<name>_createServerFn_handler"); the dev server uses base64 JSON instead.
const PROD = process.env.SMOKE_PROD === "1";

const fnId = (file, name) =>
  PROD
    ? createHash("sha256").update(`${file.slice(1)}--${name}_createServerFn_handler`).digest("hex")
    : Buffer.from(JSON.stringify({ file: `${file}?tss-serverfn-split`, export: `${name}_createServerFn_handler` })).toString("base64url");

// The dev server registers a module's server functions once the browser has loaded that module.
const warmed = new Set();
async function warm(file) {
  if (PROD || warmed.has(file)) return;
  await fetch(`${BASE_URL}${file}`);
  warmed.add(file);
}

async function callFn(file, name, data = {}, method = "POST") {
  await warm(file);
  const payload = JSON.stringify(toJSON({ data, context: {} }));
  // Browsers send Sec-Fetch-Site; production builds reject server-function calls without it (CSRF guard).
  const headers = { "x-tsr-serverFn": "true", "Sec-Fetch-Site": "same-origin" };
  const url = new URL(`${BASE_URL}/_serverFn/${fnId(file, name)}`);
  // GET server functions carry their input in ?payload=, POST ones in the body.
  if (method === "GET") url.searchParams.set("payload", payload);
  const res = await fetch(url, {
    method,
    headers: method === "GET" ? headers : { ...headers, "Content-Type": "application/json" },
    body: method === "GET" ? undefined : payload,
  });
  const text = await res.text();
  let decoded;
  try {
    decoded = fromCrossJSON(JSON.parse(text), { refs: new Map(), plugins: [] });
  } catch {
    // Errors use TanStack's own serializer plugin; detect them by their marker instead of decoding.
    decoded = { raw: text.slice(0, 300), error: text.includes('"k":["error"]') };
  }
  return { status: res.status, payload: decoded };
}

const server = (name, data) => callFn("/src/lib/server-fns.js", name, data);
const queries = (name, data) => callFn("/src/lib/queries.js", name, data, "GET");

function check(label, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

async function run() {
  for (const path of ["/", "/overview", "/landing", "/stations", "/incidents", "/tickets", "/calls", "/admin"]) {
    const res = await fetch(`${BASE_URL}${path}`);
    check(`GET ${path}`, res.status === 200, `status ${res.status}`);
  }

  const health = await fetch(`${BASE_URL}/api/health`);
  const healthBody = await health.json().catch(() => ({}));
  check("GET /api/health", health.status === 200 && healthBody.ok === true, `db ${healthBody.db}`);

  if (process.env.SMOKE_READS !== "0") {
    const stations = await queries("listStations");
    check("read: listStations", stations.status === 200 && stations.payload?.result?.length > 0, `status ${stations.status}`);
    const incidents = await queries("listIncidents");
    check("read: listIncidents", incidents.status === 200 && Array.isArray(incidents.payload?.result), `status ${incidents.status}`);
  }

  const inject = await server("injectDemoReading", { stationId: "stn-pun", scenario: "cyclone_drop" });
  check("injectDemoReading", inject.status === 200 && inject.payload?.result?.ok === true, `status ${inject.status}`);

  const detect = await server("detectAnomalies", { stationId: "stn-pun" });
  check("detectAnomalies", detect.status === 200 && typeof detect.payload?.result?.created === "number", `created ${detect.payload?.result?.created}`);

  const call = await server("startVoiceCheck", { stationId: "stn-rat", anomalyId: "anom-1" });
  const callId = call.payload?.result?.callId;
  check("startVoiceCheck", call.status === 200 && Boolean(callId), `callId ${callId}`);

  const reply = await server("submitVoiceReply", { callId, replyText: "pressure sensor kharab hai, baarish nahi hui" });
  check("submitVoiceReply → fault", reply.payload?.result?.outcome === "fault", `outcome ${reply.payload?.result?.outcome}`);

  const invalid = await server("submitVoiceReply", { callId, replyText: "" });
  check("validation rejects empty reply", invalid.status >= 400 || Boolean(invalid.payload?.error), `status ${invalid.status}`);

  if (PROD) {
    // The page HTML links its stylesheet; that file must be served from dist/client.
    const html = await (await fetch(`${BASE_URL}/`)).text();
    const css = html.match(/href="(\/assets\/[^"]+\.css)"/)?.[1];
    const cssRes = css ? await fetch(`${BASE_URL}${css}`) : null;
    check("static asset served", cssRes?.status === 200 && /text\/css/.test(cssRes.headers.get("content-type") || ""), css || "no css link");

    const crossSite = await fetch(`${BASE_URL}/_serverFn/${fnId("/src/lib/server-fns.js", "detectAnomalies")}`, {
      method: "POST",
      headers: { "x-tsr-serverFn": "true", "Sec-Fetch-Site": "cross-site", "Content-Type": "application/json" },
      body: JSON.stringify(toJSON({ data: {}, context: {} })),
    });
    check("cross-site call rejected", crossSite.status === 403, `status ${crossSite.status}`);
  }

  if (process.env.SMOKE_LOCAL_DB_GONE === "1") {
    const res = await fetch(`${BASE_URL}/api/local-db`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "AuditLog", method: "list", args: [] }),
    });
    const body = await res.text();
    check("/api/local-db no longer exposes data", !body.includes('"ok":true'), `status ${res.status}`);
  }

  console.log(failures ? `\n${failures} check(s) failed` : "\nAll smoke checks passed");
  process.exit(failures ? 1 : 0);
}

run().catch((error) => {
  console.error("Smoke test crashed:", error);
  process.exit(1);
});
