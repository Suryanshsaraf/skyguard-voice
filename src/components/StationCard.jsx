import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import BorderBeam from "@/components/fx/BorderBeam";
import { LANGUAGES } from "@/lib/skyguard";
import { cn } from "@/lib/utils";

const ACCENT = {
  normal: { bar: "bg-normal", glow: "hsl(var(--normal))" },
  watch: { bar: "bg-watch", glow: "hsl(var(--watch))" },
  alert: { bar: "bg-alert", glow: "hsl(var(--alert))" },
  maintenance: { bar: "bg-maintenance", glow: "hsl(var(--maintenance))" },
};

export default function StationCard({ station }) {
  const accent = ACCENT[station.status] || ACCENT.normal;
  const language = LANGUAGES[station.language];

  return (
    <Link
      to="/stations/$stationId"
      params={{ stationId: station.id }}
      className="panel group block h-full overflow-hidden p-5 transition-transform duration-300 hover:-translate-y-1"
    >
      {station.status === "alert" && <BorderBeam color={accent.glow} duration={4} />}
      <span className={cn("absolute inset-x-0 top-0 h-[2px] opacity-80", accent.bar)} />
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-[0.18] blur-2xl transition-opacity duration-500 group-hover:opacity-40"
        style={{ background: accent.glow }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="num text-[11px] tracking-wider text-muted-foreground">{station.code}</p>
          <p className="mt-0.5 truncate font-heading text-[16px] font-semibold tracking-tight text-foreground">{station.name}</p>
        </div>
        <StatusPill status={station.status} />
      </div>

      <p className="relative mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">
          {station.district}, {station.state}
        </span>
      </p>

      <div className="relative mt-4 flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-[12px]">
          <Phone className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate text-foreground">{station.caretaker_name || "Caretaker unassigned"}</span>
        </span>
        <span className="shrink-0 text-[11px] text-muted-foreground">
          {language?.label || "Hindi"} <span className="text-foreground/80">{language?.native}</span>
        </span>
      </div>

      <span className="relative mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-primary opacity-0 transition-all duration-300 group-hover:opacity-100">
        Open station <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
