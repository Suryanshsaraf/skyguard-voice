import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, CloudLightning, HelpCircle, Wrench } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusPill from "@/components/StatusPill";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchIncidents } from "@/lib/data";
import { clockOf, dayOf, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import Segmented from "@/components/fx/Segmented";
import BorderBeam from "@/components/fx/BorderBeam";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import EmptyState, { WeatherGlyph } from "@/components/fx/EmptyState";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_console/incidents/")({
  component: IncidentsPage,
  head: () => ({ meta: [{ title: "Incidents — SkyGuard Voice" }] }),
});

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "weather", label: "Weather", dot: "bg-alert" },
  { key: "fault", label: "Sensor faults", dot: "bg-maintenance" },
  { key: "review", label: "Needs review", dot: "bg-watch" },
];

const CATEGORY_STYLE = {
  weather: { icon: CloudLightning, ring: "bg-alert/10 text-alert ring-alert/30", glow: "hsl(var(--alert))" },
  fault: { icon: Wrench, ring: "bg-maintenance/10 text-maintenance ring-maintenance/30", glow: "hsl(var(--maintenance))" },
  review: { icon: HelpCircle, ring: "bg-watch/10 text-watch ring-watch/30", glow: "hsl(var(--watch))" },
};

function ConfidenceMini({ value }) {
  const percent = Math.round((Number(value) || 0) * 100);
  const tone = percent >= 75 ? "bg-normal" : percent >= 50 ? "bg-watch" : "bg-alert";
  return (
    <div className="w-24 shrink-0">
      <div className="flex items-baseline justify-between text-[10px] text-muted-foreground">
        <span>Confidence</span>
        <span className="num text-[12px] font-medium text-foreground">{percent}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function IncidentsPage() {
  const { role, user } = useView();
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const incidentsQuery = useQuery({ queryKey: ["incidents"], queryFn: fetchIncidents });

  const visible = (incidentsQuery.data || []).filter(
    (incident) => role !== "caretaker" || !user?.station_id || incident.station_id === user.station_id,
  );
  const incidents = visible.filter(
    (incident) =>
      (category === "all" || incident.category === category) && (status === "all" || incident.status === status),
  );
  const categoryOptions = CATEGORIES.map((option) => ({
    ...option,
    count: option.key === "all" ? visible.length : visible.filter((incident) => incident.category === option.key).length,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Triage board"
        title="Incidents"
        description="Every anomaly that reached a caretaker lands here with the reply as evidence. Weather alerts wait for an officer; faults become repair tickets."
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Segmented options={categoryOptions} value={category} onChange={setCategory} ariaLabel="Filter by category" />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-10 w-full rounded-full border-border bg-card/70 text-xs backdrop-blur-xl sm:w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">All statuses</SelectItem>
            <SelectItem value="open" className="text-xs">Open</SelectItem>
            <SelectItem value="in_review" className="text-xs">In review</SelectItem>
            <SelectItem value="closed" className="text-xs">Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {incidentsQuery.isLoading ? (
        <div className="panel flex flex-col items-center justify-center gap-2 p-16 text-xs">
          <WeatherGlyph mode="rain" />
          <span className="text-shimmer font-medium">Loading incidents…</span>
        </div>
      ) : incidents.length === 0 ? (
        <EmptyState title="No incidents match" body="Change the filters, or place a voice check to create one." />
      ) : (
        <Stagger key={`${category}-${status}`} className="space-y-2.5" stagger={0.04}>
          {incidents.map((incident) => {
            const style = CATEGORY_STYLE[incident.category] || CATEGORY_STYLE.review;
            const Icon = style.icon;
            const live = incident.category === "weather" && incident.status !== "closed";
            return (
              <StaggerItem key={incident.id}>
                <Link
                  to="/incidents/$incidentId"
                  params={{ incidentId: incident.id }}
                  className="panel group flex items-center gap-4 overflow-hidden p-4 transition-transform duration-300 hover:translate-x-1"
                >
                  {live && <BorderBeam color={style.glow} duration={6} />}
                  <span className={cn("relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1", style.ring)}>
                    {live && <span className="absolute inset-0 rounded-xl ring-1 ring-alert/50 motion-safe:animate-ring-pulse" />}
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="num rounded-md bg-secondary px-1.5 py-0.5 text-[10.5px] text-muted-foreground">{incident.reference}</span>
                      <StatusPill status={incident.category} />
                      <StatusPill status={incident.status} />
                    </div>
                    <p className="truncate text-[14px] font-semibold text-foreground">{incident.title}</p>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      <span className="num">{incident.station_code}</span> · {incident.station_name} · {dayOf(incident.detected_at)}{" "}
                      {clockOf(incident.detected_at)}
                      <span className="sm:hidden"> · confidence {pct(incident.confidence)}</span>
                    </p>
                  </div>
                  <div className="hidden sm:block">
                    <ConfidenceMini value={incident.confidence} />
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}