import { Link } from "@tanstack/react-router";
import StatusPill from "@/components/StatusPill";

export default function IncidentTable({ items = [], title = "Active incidents", emptyHint = "No incidents recorded yet." }) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="eyebrow">Triage board</p>
          <h2 className="mt-1 font-heading text-base font-medium text-foreground">{title}</h2>
        </div>
        <Link to="/incidents" className="text-[11px] font-medium text-primary hover:underline">
          View all →
        </Link>
      </div>

      <div className="hidden grid-cols-[100px_minmax(0,1.5fr)_130px_120px_90px_90px] gap-3 border-b border-border px-5 py-2 text-[10px] uppercase tracking-[0.14em] text-muted-foreground md:grid">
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
              className="row-hover grid grid-cols-2 gap-2 px-5 py-3 md:grid-cols-[100px_minmax(0,1.5fr)_130px_120px_90px_90px] md:items-center md:gap-3"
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
              <span className="num hidden text-[11px] text-muted-foreground md:block">
                {incident.confidence != null ? `${Math.round(incident.confidence * 100)}%` : "—"}
              </span>
              <span className="num hidden text-right text-[11px] text-muted-foreground md:block">{incident.detected_at}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}