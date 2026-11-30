import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "@/lib/db";

// Read-only server functions. Pages call them through src/lib/data.js; each one runs a fixed,
// known query, so the browser can never run arbitrary database methods.
// Each export spells out createServerFn(...) in full: TanStack's compiler only turns direct calls
// into endpoints, so do not wrap them in a helper.
const none = z.object({}).optional();
const byId = z.object({ id: z.string().max(120) });
const byOptionalId = z.object({ id: z.string().max(120).nullable().optional() });
const items = (page) => page.items || [];

export const listStations = createServerFn({ method: "GET" })
  .validator(none)
  .handler(async () => items(await getDb().entities.Station.list({ sort: "code", limit: 100 })));

export const getStation = createServerFn({ method: "GET" })
  .validator(byId)
  .handler(({ data }) => getDb().entities.Station.get(data.id));

export const listAnomalies = createServerFn({ method: "GET" })
  .validator(none)
  .handler(async () => items(await getDb().entities.Anomaly.list({ sort: "-detected_at", limit: 60 })));

export const getAnomaly = createServerFn({ method: "GET" })
  .validator(byOptionalId)
  .handler(({ data }) => (data.id ? getDb().entities.Anomaly.get(data.id).catch(() => null) : null));

export const listAnomaliesForStation = createServerFn({ method: "GET" })
  .validator(byId)
  .handler(async ({ data }) =>
    items(await getDb().entities.Anomaly.filter({ station_id: data.id }, { sort: "-detected_at", limit: 20 })),
  );

export const listIncidents = createServerFn({ method: "GET" })
  .validator(none)
  .handler(async () => items(await getDb().entities.Incident.list({ sort: "-detected_at", limit: 100 })));

export const getIncident = createServerFn({ method: "GET" })
  .validator(byId)
  .handler(({ data }) => getDb().entities.Incident.get(data.id));

export const listTickets = createServerFn({ method: "GET" })
  .validator(none)
  .handler(async () => items(await getDb().entities.Ticket.list({ sort: "-opened_at", limit: 100 })));

export const listCalls = createServerFn({ method: "GET" })
  .validator(none)
  .handler(async () => items(await getDb().entities.CallLog.list({ sort: "-started_at", limit: 20 })));

export const listReadings = createServerFn({ method: "GET" })
  .validator(byId)
  .handler(async ({ data }) =>
    items(await getDb().entities.Reading.filter({ station_id: data.id }, { sort: "-timestamp", limit: 36 })).reverse(),
  );

export const listTranscriptsFor = createServerFn({ method: "GET" })
  .validator(byOptionalId)
  .handler(async ({ data }) =>
    data.id
      ? items(await getDb().entities.Transcript.filter({ incident_id: data.id }, { sort: "-created_date", limit: 20 }))
      : [],
  );

export const listCallsForIncident = createServerFn({ method: "GET" })
  .validator(byOptionalId)
  .handler(async ({ data }) =>
    data.id ? items(await getDb().entities.CallLog.filter({ incident_id: data.id }, { sort: "-started_at", limit: 20 })) : [],
  );

export const getTicketFor = createServerFn({ method: "GET" })
  .validator(byOptionalId)
  .handler(async ({ data }) =>
    data.id ? items(await getDb().entities.Ticket.filter({ incident_id: data.id }, { limit: 1 }))[0] || null : null,
  );

export const getSettings = createServerFn({ method: "GET" })
  .validator(none)
  .handler(async () => items(await getDb().entities.Settings.list({ limit: 1 }))[0] || null);

export const listAuditLogs = createServerFn({ method: "GET" })
  .validator(none)
  .handler(async () => items(await getDb().entities.AuditLog.list({ sort: "-timestamp", limit: 100 })));
