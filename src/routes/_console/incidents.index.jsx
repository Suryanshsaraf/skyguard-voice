import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Loader2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusPill from "@/components/StatusPill";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchIncidents } from "@/lib/data";
import { clockOf, dayOf, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_console/incidents/")({
  component: IncidentsPage,
  head: () => ({ meta: [{ title: "Incidents — SkyGuard Voice" }] }),
});

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "weather", label: "Weather" },
  { key: "fault", label: "Sensor faults" },
  { key: "review", label: "Needs review" },
];

function IncidentsPage() {
  const { role, user } = useView();
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const incidentsQuery = useQuery({ queryKey: ["incidents"], queryFn: fetchIncidents });

  const incidents = (incidentsQuery.data || []).filter(
    (incident) =>
      (category === "all" || incident.category === category) &&
      (status === "all" || incident.status === status) &&
      (role !== "caretaker" || !user?.station_id || incident.station_id === user.station_id),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Triage board"
        title="Incidents"
        description="Every anomaly that reached a caretaker lands here with the reply as evidence. Weather alerts wait for an officer; faults become repair tickets."
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setCategory(option.key)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors",
                category === option.key
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-card/60 text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 w-full border-border bg-card/60 text-xs sm:w-[170px]">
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
        <div className="panel flex items-center justify-center gap-2 p-16 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading incidents…
        </div>
      ) : incidents.length === 0 ? (
        <div className="panel p-10 text-center text-xs text-muted-foreground">
          No incidents match this filter. Place a voice check to create one.
        </div>
      ) : (
        <div className="space-y-2">
          {incidents.map((incident) => (
            <Link
              key={incident.id}
              to="/incidents/$incidentId"
              params={{ incidentId: incident.id }}
              className="panel row-hover flex items-center justify-between gap-4 p-4"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="num text-[10px] text-muted-foreground">{incident.reference}</span>
                  <StatusPill status={incident.category} />
                  <StatusPill status={incident.status} />
                </div>
                <p className="truncate text-[13px] font-medium text-foreground">{incident.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {incident.station_code} · {incident.station_name} · {dayOf(incident.detected_at)}{" "}
                  {clockOf(incident.detected_at)} · confidence {pct(incident.confidence)}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}