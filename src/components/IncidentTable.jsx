import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import SectionHeader from "@/components/SectionHeader";

export default function IncidentTable({ items = [], title = "Active incidents", emptyHint = "No incidents recorded yet." }) {
  return (
    <section className="panel overflow-hidden">
      <SectionHeader label="Triage board" title={title}>
        <Link to="/incidents" className="group inline-flex items-center gap-1 text-[12px] font-medium text-primary">
          View all
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </SectionHeader>

      <div className="hidden grid-cols-[100px_minmax(0,1.5fr)_130px_120px_110px_80px] gap-3 border-b border-border px-5 py-2 text-[10px] uppercase tracking-[0.14em] text-muted-foreground md:grid">
        <span>Ref</span>
        <span>Station</span>
        <span>Category</span>
        <span>Status</span>
        <span>Confidence</span>
        <span className="text-right">Detected</span>
      </div>

      <ul className="divide-y divide-border">
        {items.length === 0 && <li className="px-5 py-10 text-center text-xs text-muted-foreground">{emptyHint}</li>}
        {items.map((incident) => (
          <li key={incident.id}>
            <Link
              to="/incidents/$incidentId"
              params={{ incidentId: incident.id }}
              className="row-hover grid grid-cols-2 gap-2 px-5 py-3 md:grid-cols-[100px_minmax(0,1.5fr)_130px_120px_110px_80px] md:items-center md:gap-3"
            >
              <span className="num text-[11px] text-muted-foreground">{incident.reference}</span>
              <span className="col-span-1 min-w-0 text-[13px] font-medium text-foreground md:col-span-1">
                <span className="block truncate">{incident.station_name}</span>
                <span className="block truncate text-[11px] font-normal text-muted-foreground md:hidden">{incident.title}</span>
              </span>
              <span className="hidden md:block">
                <StatusPill status={incident.category} />
              </span>
              <span className="justify-self-end md:justify-self-start">
                <StatusPill status={incident.status} />
              </span>
              <span className="hidden items-center gap-2 md:flex">
                <span className="h-1.5 w-10 overflow-hidden rounded-full bg-secondary">
                  <span
                    className={`block h-full rounded-full ${(incident.confidence || 0) >= 0.75 ? "bg-normal" : (incident.confidence || 0) >= 0.5 ? "bg-watch" : "bg-alert"}`}
                    style={{ width: `${Math.round((incident.confidence || 0) * 100)}%` }}
                  />
                </span>
                <span className="num text-[11px] text-muted-foreground">
                  {incident.confidence != null ? `${Math.round(incident.confidence * 100)}%` : "—"}
                </span>
              </span>
              <span className="num hidden text-right text-[11px] text-muted-foreground md:block">{incident.detected_at}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}