import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import Timeline from "@/components/Timeline";
import TranscriptCard from "@/components/TranscriptCard";
import IncidentActions from "@/components/IncidentActions";
import TicketCard from "@/components/TicketCard";
import { fetchAnomaly, fetchIncident, fetchTicketFor, fetchTranscriptFor } from "@/lib/data";
import { LANGUAGES, PARAMS } from "@/lib/skyguard";
import { clockOf, dayOf, pct } from "@/lib/format";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_authed/incidents/$incidentId")({
  component: IncidentPage,
  head: () => ({ meta: [{ title: "Incident detail — SkyGuard Voice" }] }),
});

const loadIncident = async (incidentId) => {
  const incident = await fetchIncident(incidentId);
  const [transcript, ticket, anomaly] = await Promise.all([
    fetchTranscriptFor(incident.id),
    fetchTicketFor(incident.id),
    fetchAnomaly(incident.anomaly_id),
  ]);
  return { incident, transcript, ticket, anomaly };
};

function IncidentPage() {
  const { incidentId } = Route.useParams();
  const { user } = useView();
  const { data, isLoading } = useQuery({ queryKey: ["incident", incidentId], queryFn: () => loadIncident(incidentId) });

  if (isLoading || !data) {
    return (
      <div className="panel flex items-center justify-center gap-2 p-16 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading incident…
      </div>
    );
  }

  const { incident, transcript, ticket, anomaly } = data;

  return (
    <div className="space-y-6">
      <Link to="/incidents" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All incidents
      </Link>

      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="num text-[11px] text-muted-foreground">{incident.reference}</span>
            <StatusPill status={incident.category} />
            <StatusPill status={incident.status} />
          </div>
          <h1 className="font-heading text-[24px] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[28px]">
            {incident.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            <Link to="/stations/$stationId" params={{ stationId: incident.station_id }} className="hover:text-foreground">
              {incident.station_code} · {incident.station_name}
            </Link>{" "}
            · {dayOf(incident.detected_at)} {clockOf(incident.detected_at)} · {LANGUAGES[incident.language]?.label || "—"}
          </p>
        </div>
        <div className="text-right">
          <p className="eyebrow">Confidence</p>
          <p className="num mt-1 text-2xl text-foreground">{pct(incident.confidence)}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="panel p-4">
            <p className="eyebrow">What the system decided</p>
            <p className="mt-2 text-[13px] leading-relaxed text-foreground">{incident.description}</p>
            <div className="mt-4 rounded-lg border border-border bg-background/50 p-3">
              <p className="eyebrow">Caretaker said</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-foreground">“{incident.evidence_text || "No reply recorded"}”</p>
              <p className="mt-1.5 text-[10px] text-muted-foreground">
                {incident.input_mode === "dtmf" ? "Menu key answer" : "Spoken answer"} · parsed keywords:{" "}
                {(incident.keywords || []).join(", ") || "none"}
              </p>
            </div>
            {incident.resolution_note && (
              <p className="mt-3 rounded-lg border border-border bg-background/50 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                Officer note · {incident.resolution_note}
              </p>
            )}
          </div>

          {anomaly && (
            <div className="panel p-4">
              <p className="eyebrow">Instrument evidence</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-3">
                <span className="num text-xl text-foreground">
                  {Number(anomaly.value).toFixed(1)}
                  <span className="ml-1 text-[11px] text-muted-foreground">{PARAMS[anomaly.parameter]?.unit}</span>
                </span>
                <span className="num text-[11px] text-muted-foreground">
                  baseline {Number(anomaly.baseline).toFixed(1)} · z {Number(anomaly.z_score).toFixed(1)}
                </span>
                <StatusPill status={anomaly.severity} />
                <StatusPill status={anomaly.status === "open" ? "watch" : "closed"} label={anomaly.status.replace(/_/g, " ")} />
              </div>
              {anomaly.neighbor_note && (
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{anomaly.neighbor_note}</p>
              )}
            </div>
          )}

          <div className="panel p-4">
            <p className="eyebrow">Audit trail</p>
            <div className="mt-3">
              <Timeline items={incident.timeline || []} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <IncidentActions incident={incident} />
          <TranscriptCard transcript={transcript} />
          {ticket ? (
            <TicketCard ticket={ticket} assignee={user?.full_name} />
          ) : (
            <div className="panel p-4">
              <p className="eyebrow">Repair ticket</p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                No repair ticket linked. Marking this as a sensor fault opens one and quarantines the reading.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}