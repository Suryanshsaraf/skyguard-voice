import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Droplets, Gauge, MapPin, PhoneCall, Thermometer, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusPill from "@/components/StatusPill";
import ReadingChart from "@/components/ReadingChart";
import TranscriptCard from "@/components/TranscriptCard";
import Timeline from "@/components/Timeline";
import SeverityMeter from "@/components/SeverityMeter";
import TextEffect from "@/components/fx/TextEffect";
import DecryptText from "@/components/fx/DecryptText";
import NumberTicker from "@/components/fx/NumberTicker";
import BorderBeam from "@/components/fx/BorderBeam";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import { WeatherGlyph } from "@/components/fx/EmptyState";
import {
  fetchAnomaliesForStation,
  fetchIncidents,
  fetchReadings,
  fetchStation,
  fetchTicketFor,
  fetchTickets,
  fetchTranscriptFor,
} from "@/lib/data";
import { LANGUAGES, PARAMS } from "@/lib/skyguard";
import { clockOf, dayOf } from "@/lib/format";

export const Route = createFileRoute("/_console/stations/$stationId")({
  component: StationPage,
  head: () => ({ meta: [{ title: "Station detail — SkyGuard Voice" }] }),
});

const loadStation = async (stationId) => {
  const [station, readings, anomalies, incidents, tickets] = await Promise.all([
    fetchStation(stationId),
    fetchReadings(stationId),
    fetchAnomaliesForStation(stationId),
    fetchIncidents(),
    fetchTickets(),
  ]);
  const stationIncidents = incidents.filter((incident) => incident.station_id === stationId);
  const latest = stationIncidents[0] || null;
  const [transcript, ticket] = await Promise.all([
    latest ? fetchTranscriptFor(latest.id) : null,
    latest ? fetchTicketFor(latest.id) : null,
  ]);
  return {
    station,
    readings,
    anomalies,
    incidents: stationIncidents,
    tickets: tickets.filter((item) => item.station_id === stationId),
    transcript,
    ticket,
  };
};

function StationPage() {
  const { stationId } = Route.useParams();
  const { data, isLoading } = useQuery({ queryKey: ["station", stationId], queryFn: () => loadStation(stationId) });

  if (isLoading || !data) {
    return (
      <div className="panel flex flex-col items-center justify-center gap-2 p-16 text-xs">
        <WeatherGlyph mode="rain" />
        <span className="text-shimmer font-medium">Loading station…</span>
      </div>
    );
  }

  const { station, readings, anomalies, incidents, tickets, transcript } = data;
  const points = (key) =>
    readings.map((reading) => ({ label: clockOf(reading.timestamp), value: Number(reading[key]) }));
  const dots = (key) =>
    anomalies
      .filter((anomaly) => anomaly.parameter === key)
      .map((anomaly) => ({ label: clockOf(anomaly.detected_at), value: Number(anomaly.value) }));
  const openAnomalies = anomalies.filter((anomaly) => anomaly.status === "open");
  const latest = readings[readings.length - 1] || {};
  const readouts = [
    { key: "pressure", label: "Pressure", unit: "hPa", icon: Gauge, tone: "text-chart-pressure", glow: "hsl(var(--chart-pressure))" },
    { key: "temperature", label: "Temperature", unit: "°C", icon: Thermometer, tone: "text-chart-temperature", glow: "hsl(var(--chart-temperature))" },
    { key: "humidity", label: "Humidity", unit: "%", icon: Droplets, tone: "text-chart-humidity", glow: "hsl(var(--chart-humidity))" },
  ];

  return (
    <div className="space-y-6">
      <Link to="/stations" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All stations
      </Link>

      <section className="panel relative overflow-hidden p-6 sm:p-7">
        {station.status === "alert" && <BorderBeam color="hsl(var(--alert))" duration={5} />}
        <div className="line-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_100%_0%,#000_10%,transparent_65%)]" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
              <DecryptText text={station.code} className="num rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 font-medium text-primary" />
              <span className="num">
                {station.latitude?.toFixed(2)}°N {station.longitude?.toFixed(2)}°E
              </span>
            </p>
            <TextEffect
              as="h1"
              className="font-heading text-[30px] font-semibold leading-tight tracking-[-0.03em] sm:text-[40px]"
              segmentClassName="ink-gradient pb-1"
            >
              {station.name}
            </TextEffect>
            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              {station.district}, {station.state} · {LANGUAGES[station.language]?.label || "Hindi"} voice line{" "}
              <span className="text-foreground/80">{LANGUAGES[station.language]?.native}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill status={station.status} className="px-2.5 py-1 text-[12px]" />
            <Button asChild size="sm" className="rounded-full">
              <Link to="/calls" search={{ station: station.id }}>
                <PhoneCall className="mr-1 h-3.5 w-3.5" />
                Voice check
              </Link>
            </Button>
          </div>
        </div>

        <Stagger className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" delay={0.2}>
          {readouts.map((readout) => {
            const Icon = readout.icon;
            const value = Number(latest[readout.key]);
            return (
              <StaggerItem key={readout.key} className="relative overflow-hidden rounded-xl border border-border/70 bg-background/40 p-3.5 backdrop-blur-xl">
                <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full opacity-30 blur-xl" style={{ background: readout.glow }} />
                <p className="relative flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Icon className={`h-3.5 w-3.5 ${readout.tone}`} />
                  {readout.label}
                </p>
                <p className="relative mt-1.5 text-[26px] font-semibold leading-none text-foreground">
                  {Number.isFinite(value) ? <NumberTicker value={value} decimals={1} /> : "—"}
                  <span className="ml-1 text-[11px] font-normal text-muted-foreground">{readout.unit}</span>
                </p>
              </StaggerItem>
            );
          })}
          <StaggerItem className="relative overflow-hidden rounded-xl border border-border/70 bg-background/40 p-3.5 backdrop-blur-xl">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <TriangleAlert className={`h-3.5 w-3.5 ${openAnomalies.length ? "text-watch" : "text-normal"}`} />
              Open anomalies
            </p>
            <p className={`mt-1.5 text-[26px] font-semibold leading-none ${openAnomalies.length ? "text-watch" : "text-foreground"}`}>
              <NumberTicker value={openAnomalies.length} />
            </p>
          </StaggerItem>
        </Stagger>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ReadingChart title="Pressure" unit="hPa" color="hsl(var(--chart-pressure))" points={points("pressure")} dots={dots("pressure")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <ReadingChart title="Temperature" unit="°C" color="hsl(var(--chart-temperature))" points={points("temperature")} dots={dots("temperature")} />
            <ReadingChart title="Humidity" unit="%" color="hsl(var(--chart-humidity))" points={points("humidity")} dots={dots("humidity")} />
          </div>
          <p className="text-[10px] text-muted-foreground">
            Pink markers are flagged anomalies. Quarantined readings stay in the record but are excluded from analytics.
          </p>

          <div className="panel p-4">
            <p className="eyebrow">Incident history</p>
            {incidents.length === 0 ? (
              <p className="mt-2 text-[12px] text-muted-foreground">No incidents at this station yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {incidents.slice(0, 5).map((incident) => (
                  <li key={incident.id}>
                    <Link
                      to="/incidents/$incidentId"
                      params={{ incidentId: incident.id }}
                      className="row-hover flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-foreground">{incident.title}</p>
                        <p className="num text-[10px] text-muted-foreground">
                          {incident.reference} · {dayOf(incident.detected_at)} {clockOf(incident.detected_at)}
                        </p>
                      </div>
                      <StatusPill status={incident.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel p-4">
            <p className="eyebrow">Caretaker</p>
            <p className="mt-2 text-sm font-medium text-foreground">{station.caretaker_name || "Unassigned"}</p>
            <p className="num text-[11px] text-muted-foreground">{station.caretaker_contact || "No number on file"}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {LANGUAGES[station.language]?.label} · {LANGUAGES[station.language]?.native}
            </p>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              Calls run over the plain phone network, so a 2G handset is enough. No app, no data plan.
            </p>
          </div>

          <div className="panel p-4">
            <p className="eyebrow">Open anomalies</p>
            {openAnomalies.length === 0 ? (
              <p className="mt-2 text-[12px] text-muted-foreground">Nothing open. Latest readings are within range.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {openAnomalies.map((anomaly) => (
                  <li key={anomaly.id} className="well p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-foreground">
                        {PARAMS[anomaly.parameter]?.label} {Number(anomaly.value).toFixed(1)} {PARAMS[anomaly.parameter]?.unit}
                      </p>
                      <SeverityMeter severity={anomaly.severity} />
                    </div>
                    <p className="num mt-1 text-[10px] text-muted-foreground">
                      z {Number(anomaly.z_score).toFixed(1)} · baseline {Number(anomaly.baseline).toFixed(1)}
                    </p>
                    {anomaly.neighbor_note && (
                      <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{anomaly.neighbor_note}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <TranscriptCard transcript={transcript} />

          {tickets.length > 0 && (
            <div className="panel p-4">
              <p className="eyebrow">Repair tickets</p>
              <ul className="mt-2 space-y-1.5">
                {tickets.map((ticket) => (
                  <li key={ticket.id} className="flex items-center justify-between gap-2">
                    <span className="num text-[11px] text-muted-foreground">{ticket.reference}</span>
                    <StatusPill status={ticket.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {incidents[0]?.timeline?.length > 0 && (
            <div className="panel p-4">
              <p className="eyebrow">Latest timeline</p>
              <div className="mt-3">
                <Timeline items={incidents[0].timeline.slice(-4)} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}