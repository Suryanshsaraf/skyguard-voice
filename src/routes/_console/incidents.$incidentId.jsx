import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Bot, Edit3, Gauge, History, Loader2, PhoneCall, Quote, Users } from "lucide-react";
import { toast } from "sonner";
import StatusPill from "@/components/StatusPill";
import Timeline from "@/components/Timeline";
import TranscriptCard from "@/components/TranscriptCard";
import IncidentActions from "@/components/IncidentActions";
import TicketCard from "@/components/TicketCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  fetchAnomaly,
  fetchCallsForIncident,
  fetchIncident,
  fetchTicketFor,
  fetchTranscriptFor,
  fetchTranscriptsFor,
} from "@/lib/data";
import { correctTranscript } from "@/lib/server-fns";
import { LANGUAGES, PARAMS } from "@/lib/skyguard";
import { clockOf, dayOf, pct } from "@/lib/format";
import { useView } from "@/lib/view";
import TextEffect from "@/components/fx/TextEffect";
import DecryptText from "@/components/fx/DecryptText";
import RadialGauge from "@/components/fx/RadialGauge";
import BorderBeam from "@/components/fx/BorderBeam";
import SeverityMeter from "@/components/SeverityMeter";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import { WeatherGlyph } from "@/components/fx/EmptyState";

export const Route = createFileRoute("/_console/incidents/$incidentId")({
  component: IncidentPage,
  head: () => ({ meta: [{ title: "Incident detail — SkyGuard Voice" }] }),
});

const loadIncident = async (incidentId) => {
  const incident = await fetchIncident(incidentId);
  const [transcript, transcripts, calls, ticket, anomaly] = await Promise.all([
    fetchTranscriptFor(incident.id),
    fetchTranscriptsFor(incident.id),
    fetchCallsForIncident(incident.id),
    fetchTicketFor(incident.id),
    fetchAnomaly(incident.anomaly_id),
  ]);
  return { incident, transcript, transcripts, calls, ticket, anomaly };
};

function IncidentPage() {
  const { incidentId } = Route.useParams();
  const { user } = useView();
  const queryClient = useQueryClient();
  const fixTranscript = useServerFn(correctTranscript);

  const { data, isLoading } = useQuery({ queryKey: ["incident", incidentId], queryFn: () => loadIncident(incidentId) });
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [saving, setSaving] = useState(false);

  if (isLoading || !data) {
    return (
      <div className="panel flex flex-col items-center justify-center gap-2 p-16 text-xs">
        <WeatherGlyph mode="rain" />
        <span className="text-shimmer font-medium">Loading incident…</span>
      </div>
    );
  }

  const { incident, transcript, transcripts, calls, ticket, anomaly } = data;
  const facts = incident.extracted_facts || transcript?.extracted_facts;

  const saveCorrection = async () => {
    if (!draftText.trim()) return;
    setSaving(true);
    try {
      await fixTranscript({
        data: {
          incidentId: incident.id,
          transcriptId: transcript?.id,
          correctedText: draftText.trim(),
        },
      });
      toast.success("Transcript corrected and incident reclassified");
      setEditing(false);
      queryClient.invalidateQueries();
    } catch (err) {
      toast.error(err?.message || "Could not update transcript");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/incidents" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All incidents
      </Link>

      <section className="panel relative overflow-hidden p-6 sm:p-7">
        {incident.category === "weather" && incident.status !== "closed" && <BorderBeam color="hsl(var(--alert))" duration={5} />}
        <div className="line-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_0%_0%,#000_10%,transparent_60%)]" />
        <div
          className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full opacity-30 blur-3xl"
          style={{
            background:
              incident.category === "weather"
                ? "hsl(var(--alert))"
                : incident.category === "fault"
                  ? "hsl(var(--maintenance))"
                  : "hsl(var(--watch))",
          }}
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <DecryptText
                text={incident.reference}
                className="num rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-[12px] font-medium text-primary"
              />
              <StatusPill status={incident.category} />
              <StatusPill status={incident.status} />
            </div>
            <TextEffect
              as="h1"
              className="font-heading text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[34px]"
              segmentClassName="ink-gradient pb-1"
            >
              {incident.title}
            </TextEffect>
            <p className="text-[13px] text-muted-foreground">
              <Link
                to="/stations/$stationId"
                params={{ stationId: incident.station_id }}
                className="font-medium text-foreground hover:text-primary"
              >
                {incident.station_code} · {incident.station_name}
              </Link>{" "}
              · {dayOf(incident.detected_at)} {clockOf(incident.detected_at)} · {LANGUAGES[incident.language]?.label || "—"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <RadialGauge value={incident.confidence} label="Decision confidence" />
            <Button asChild size="sm" variant="outline" className="rounded-full border-border">
              <Link to="/calls" search={{ stationId: incident.station_id, incidentId: incident.id }}>
                <PhoneCall className="mr-1 h-3.5 w-3.5" />
                Follow-up call
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Stagger className="space-y-4 lg:col-span-2" delay={0.15} stagger={0.08}>
          <StaggerItem className="panel p-5">
            <p className="eyebrow flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5 text-primary" /> What the system decided
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-foreground">{incident.description}</p>
            <div className="relative mt-4 overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background/40 to-transparent p-4">
              <Quote className="pointer-events-none absolute -right-2 -top-2 h-16 w-16 rotate-180 text-primary/10" />
              <div className="flex items-center justify-between gap-2">
                <p className="eyebrow">Caretaker said</p>
                {!editing && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftText(incident.evidence_text || "");
                      setEditing(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Edit3 className="h-3 w-3" />
                    Correct transcript
                  </button>
                )}
              </div>
              {editing ? (
                <div className="mt-2 space-y-2">
                  <Textarea
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    className="min-h-[60px] border-border bg-background/70 text-xs"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" className="rounded-full" onClick={saveCorrection} disabled={saving}>
                      {saving && <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />}
                      Save &amp; reclassify
                    </Button>
                    <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="relative mt-2 font-heading text-[18px] font-medium leading-snug tracking-tight text-foreground">
                    “{incident.evidence_text || "No reply recorded"}”
                  </p>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    {incident.input_mode === "dtmf" ? "Menu key answer" : "Spoken answer"} · parsed keywords:{" "}
                    {(incident.keywords || []).join(", ") || "none"}
                  </p>
                </>
              )}
            </div>

            {facts && (
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <div className="well p-3">
                  <p className="eyebrow">Observed weather</p>
                  <p className="mt-0.5 text-[11px] font-medium text-foreground">{facts.observedWeather}</p>
                </div>
                <div className="well p-3">
                  <p className="eyebrow">Equipment status</p>
                  <p className="mt-0.5 text-[11px] font-medium text-foreground">{facts.equipmentStatus}</p>
                </div>
                <div className="well p-3">
                  <p className="eyebrow">Power &amp; wiring</p>
                  <p className="mt-0.5 text-[11px] font-medium text-foreground">{facts.powerStatus}</p>
                </div>
              </div>
            )}

            {incident.resolution_note && (
              <p className="mt-3 rounded-lg border border-border bg-background/50 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                Officer note · {incident.resolution_note}
              </p>
            )}
          </StaggerItem>

          {transcripts.length > 1 && (
            <StaggerItem className="panel p-5">
              <p className="eyebrow flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" /> All caretaker observations ({transcripts.length} calls compared)</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {transcripts.map((item, idx) => (
                  <div key={item.id} className="well p-3">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>Call #{transcripts.length - idx} · {LANGUAGES[item.language]?.label || item.language}</span>
                      <span className="num">{pct(item.confidence)}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-foreground">“{item.text}”</p>
                    {item.extracted_facts?.observedWeather && (
                      <p className="mt-1 text-[10px] text-muted-foreground">{item.extracted_facts.observedWeather}</p>
                    )}
                  </div>
                ))}
              </div>
            </StaggerItem>
          )}

          {anomaly && (
            <StaggerItem className="panel p-5">
              <p className="eyebrow flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5 text-primary" /> Instrument evidence
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-3">
                <span className="num text-[30px] font-semibold text-foreground">
                  {Number(anomaly.value).toFixed(1)}
                  <span className="ml-1 text-[11px] text-muted-foreground">{PARAMS[anomaly.parameter]?.unit}</span>
                </span>
                <span className="num text-[11px] text-muted-foreground">
                  baseline {Number(anomaly.baseline).toFixed(1)} · z {Number(anomaly.z_score).toFixed(1)}
                  {anomaly.ml_score ? ` · ML ${(anomaly.ml_score * 100).toFixed(0)}%` : ""}
                </span>
                <SeverityMeter severity={anomaly.severity} />
                <StatusPill status={anomaly.status === "open" ? "watch" : "closed"} label={anomaly.status.replace(/_/g, " ")} />
              </div>
              {anomaly.neighbor_note && (
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{anomaly.neighbor_note}</p>
              )}
            </StaggerItem>
          )}

          <StaggerItem className="panel p-5">
            <p className="eyebrow flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-primary" /> Audit trail ({calls.length} linked call{calls.length === 1 ? "" : "s"})
            </p>
            <div className="mt-3">
              <Timeline items={incident.timeline || []} />
            </div>
          </StaggerItem>
        </Stagger>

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
