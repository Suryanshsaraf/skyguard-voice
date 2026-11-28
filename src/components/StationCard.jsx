import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import { LANGUAGES } from "@/lib/skyguard";

export default function StationCard({ station }) {
  return (
    <Link
      to="/stations/$stationId"
      params={{ stationId: station.id }}
      className="panel group block p-4 transition-colors hover:border-primary/30"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="num text-[11px] tracking-wide text-muted-foreground">{station.code}</p>
          <p className="truncate font-heading text-sm font-medium text-foreground">{station.name}</p>
        </div>
        <StatusPill status={station.status} />
      </div>
      <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
        <MapPin className="h-3 w-3" />
        <span className="truncate">
          {station.district}, {station.state}
        </span>
      </p>
      <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[11px]">
        <span className="truncate text-muted-foreground">{station.caretaker_name || "Caretaker unassigned"}</span>
        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
          {LANGUAGES[station.language]?.label || "Hindi"}
        </span>
      </div>
    </Link>
  );
}