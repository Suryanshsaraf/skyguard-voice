const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };


export const fetchStations = async () =>
  (await db.entities.Station.list({ sort: "code", limit: 100 })).items || [];

export const fetchStation = (id) => db.entities.Station.get(id);

export const fetchAnomalies = async () =>
  (await db.entities.Anomaly.list({ sort: "-detected_at", limit: 60 })).items || [];

export const fetchAnomaly = async (id) => {
  if (!id) return null;
  return db.entities.Anomaly.get(id).catch(() => null);
};

export const fetchAnomaliesForStation = async (stationId) =>
  (await db.entities.Anomaly.filter({ station_id: stationId }, { sort: "-detected_at", limit: 20 })).items || [];

export const fetchIncidents = async () =>
  (await db.entities.Incident.list({ sort: "-detected_at", limit: 100 })).items || [];

export const fetchIncident = (id) => db.entities.Incident.get(id);

export const fetchTickets = async () =>
  (await db.entities.Ticket.list({ sort: "-opened_at", limit: 100 })).items || [];

export const fetchCalls = async () =>
  (await db.entities.CallLog.list({ sort: "-started_at", limit: 20 })).items || [];

export const fetchReadings = async (stationId) => {
  const page = await db.entities.Reading.filter({ station_id: stationId }, { sort: "-timestamp", limit: 36 });
  return (page.items || []).slice().reverse();
};

export const fetchTranscriptFor = async (incidentId) => {
  if (!incidentId) return null;
  const page = await db.entities.Transcript.filter({ incident_id: incidentId }, { sort: "-created_date", limit: 1 });
  return (page.items || [])[0] || null;
};

export const fetchTicketFor = async (incidentId) => {
  if (!incidentId) return null;
  const page = await db.entities.Ticket.filter({ incident_id: incidentId }, { limit: 1 });
  return (page.items || [])[0] || null;
};