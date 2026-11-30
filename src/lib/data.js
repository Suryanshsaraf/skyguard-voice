// Read helpers used by the pages. Each one calls a read-only server function in src/lib/queries.js,
// so all data access happens on the server.
import * as q from "@/lib/queries";

export const fetchStations = () => q.listStations({ data: {} });

export const fetchStation = (id) => q.getStation({ data: { id } });

export const fetchAnomalies = () => q.listAnomalies({ data: {} });

export const fetchAnomaly = (id) => q.getAnomaly({ data: { id: id || null } });

export const fetchAnomaliesForStation = (stationId) => q.listAnomaliesForStation({ data: { id: stationId } });

export const fetchIncidents = () => q.listIncidents({ data: {} });

export const fetchIncident = (id) => q.getIncident({ data: { id } });

export const fetchTickets = () => q.listTickets({ data: {} });

export const fetchCalls = () => q.listCalls({ data: {} });

export const fetchReadings = (stationId) => q.listReadings({ data: { id: stationId } });

export const fetchTranscriptsFor = (incidentId) => q.listTranscriptsFor({ data: { id: incidentId || null } });

export const fetchTranscriptFor = async (incidentId) => (await fetchTranscriptsFor(incidentId))[0] || null;

export const fetchCallsForIncident = (incidentId) => q.listCallsForIncident({ data: { id: incidentId || null } });

export const fetchTicketFor = (incidentId) => q.getTicketFor({ data: { id: incidentId || null } });

export const fetchSettings = () => q.getSettings({ data: {} });

export const fetchAuditLogs = () => q.listAuditLogs({ data: {} });

