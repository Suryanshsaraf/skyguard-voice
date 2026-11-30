import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CloudLightning, Loader2, PhoneCall, Radio, ScanSearch, Waves, Wrench, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import NetworkHero from "@/components/NetworkHero";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import EmptyState, { WeatherGlyph } from "@/components/fx/EmptyState";
import KpiRow from "@/components/KpiRow";
import StationGridMap from "@/components/StationGridMap";
import VoiceQueue from "@/components/VoiceQueue";
import AnomalyFeed from "@/components/AnomalyFeed";
import IncidentTable from "@/components/IncidentTable";
import { fetchAnomalies, fetchIncidents, fetchStations, fetchTickets } from "@/lib/data";
import { detectAnomalies, injectDemoReading } from "@/lib/server-fns";
import { clockOf } from "@/lib/format";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_console/overview")({
  component: OverviewPage,
  head: () => ({ meta: [{ title: "Network overview — SkyGuard Voice" }] }),
});

function OverviewPage() {
  const { role, user } = useView();
  const queryClient = useQueryClient();
  const detect = useServerFn(detectAnomalies);
  const injectDemo = useServerFn(injectDemoReading);
  const [picked, setPicked] = useState(null);
  const [running, setRunning] = useState(false);
  const [simScenario, setSimScenario] = useState("cyclone_drop");

  const stationsQuery = useQuery({ queryKey: ["stations"], queryFn: fetchStations });
  const anomaliesQuery = useQuery({ queryKey: ["anomalies"], queryFn: fetchAnomalies });
  const incidentsQuery = useQuery({ queryKey: ["incidents"], queryFn: fetchIncidents });
  const ticketsQuery = useQuery({ queryKey: ["tickets"], queryFn: fetchTickets });

  const allStations = stationsQuery.data || [];
  const stations =
    role === "caretaker" && user?.station_id
      ? allStations.filter((station) => station.id === user.station_id)
      : allStations;
  const anomalies = anomaliesQuery.data || [];
  const incidents = incidentsQuery.data || [];
  const tickets = ticketsQuery.data || [];

  const openAnomalies = anomalies.filter((anomaly) => anomaly.status === "open");
  const openWeather = incidents.filter((incident) => incident.category === "weather" && incident.status !== "closed");
  const openTickets = tickets.filter((ticket) => ticket.status !== "resolved");
  const selectedId = picked || stations.find((station) => station.status === "alert")?.id || stations[0]?.id;

  const runDetector = async () => {
    setRunning(true);
    try {
      const result = await detect({ data: {} });
      toast.success(result.created ? `${result.created} new anomaly flagged for a voice check` : "No new anomalies — network nominal");
      queryClient.invalidateQueries();
    } catch (error) {
      toast.error(error?.message || "The detector could not run");
    } finally {
      setRunning(false);
    }
  };

  const simulateAnomaly = async () => {
    const targetStation = stations.find((s) => s.status === "normal") || stations[0];
    if (!targetStation) return;
    setRunning(true);
    try {
      await injectDemo({ data: { stationId: targetStation.id, scenario: simScenario } });
      const result = await detect({ data: { stationId: targetStation.id } });
      toast.success(
        result.created
          ? `Injected ${simScenario.replace(/_/g, " ")} at ${targetStation.code} → ${result.created} anomaly queued`
          : `Simulated reading logged at ${targetStation.code}`,
      );
      queryClient.invalidateQueries();
    } catch (error) {
      toast.error(error?.message || "Could not simulate reading");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <NetworkHero stations={stations} openAnomalies={openAnomalies.length}>
        <Select value={simScenario} onValueChange={setSimScenario}>
          <SelectTrigger className="h-8 w-[158px] rounded-full border-border bg-card/70 text-[11px] backdrop-blur-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cyclone_drop" className="text-xs">Sim: Cyclone drop</SelectItem>
            <SelectItem value="temp_spike" className="text-xs">Sim: Temp spike</SelectItem>
            <SelectItem value="flatline" className="text-xs">Sim: Flatline sensor</SelectItem>
            <SelectItem value="drift" className="text-xs">Sim: Sensor drift</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" className="rounded-full border-border" onClick={simulateAnomaly} disabled={running || stations.length === 0}>
          <Zap className="mr-1 h-3.5 w-3.5 text-watch" />
          Inject &amp; detect
        </Button>
        <Button size="sm" variant="outline" className="rounded-full border-border" onClick={runDetector} disabled={running}>
          {running ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <ScanSearch className="mr-1 h-3.5 w-3.5" />}
          Run detector
        </Button>
        <Button asChild size="sm" className="rounded-full">
          <Link to="/calls">
            <PhoneCall className="mr-1 h-3.5 w-3.5" />
            Trigger voice check
          </Link>
        </Button>
      </NetworkHero>

      <KpiRow
        items={[
          { label: "Stations reporting", value: String(stations.length), hint: "Simulated AWS telemetry · IST", icon: Radio },
          { label: "Open anomalies", value: String(openAnomalies.length), hint: "Awaiting caretaker confirmation", tone: "amber", icon: Waves },
          { label: "Weather alerts", value: String(openWeather.length), hint: "Confirmed on the ground", tone: "red", icon: CloudLightning },
          { label: "Maintenance queue", value: String(openTickets.length), hint: "Sensor and power faults", tone: "violet", icon: Wrench },
        ]}
      />

      {stationsQuery.isLoading ? (
        <div className="panel flex flex-col items-center justify-center gap-2 p-16 text-xs text-muted-foreground">
          <WeatherGlyph mode="rain" />
          <span className="text-shimmer font-medium">Loading the network…</span>
        </div>
      ) : stations.length === 0 ? (
        <EmptyState title="No stations on file yet" body="Add a station record in Admin & QC to start monitoring the network." />
      ) : (
        <Stagger className="space-y-6" delay={0.25} stagger={0.1}>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <StaggerItem>
              <StationGridMap stations={stations} selectedId={selectedId} onSelect={setPicked} />
            </StaggerItem>
            <StaggerItem className="space-y-6">
              <VoiceQueue
                items={openAnomalies.slice(0, 4).map((anomaly) => ({
                  id: anomaly.id,
                  station_code: anomaly.station_code,
                  station_name: anomaly.station_name,
                  parameter: anomaly.parameter,
                  severity: anomaly.severity,
                  detected_at: clockOf(anomaly.detected_at),
                }))}
              />
              <AnomalyFeed
                items={anomalies.slice(0, 5).map((anomaly) => ({
                  id: anomaly.id,
                  station_code: anomaly.station_code,
                  parameter: anomaly.parameter,
                  value: anomaly.value,
                  baseline: anomaly.baseline,
                  z_score: anomaly.z_score,
                  severity: anomaly.severity,
                }))}
              />
            </StaggerItem>
          </div>

          <StaggerItem>
          <IncidentTable
            title="Latest incidents"
            items={incidents.slice(0, 5).map((incident) => ({
              id: incident.id,
              reference: incident.reference,
              station_name: incident.station_name,
              title: incident.title,
              category: incident.category,
              status: incident.status,
              confidence: incident.confidence,
              detected_at: clockOf(incident.detected_at),
            }))}
          />
          </StaggerItem>
        </Stagger>
      )}
    </div>
  );
}