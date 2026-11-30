import { Link } from "@tanstack/react-router";
import StatusPill from "@/components/StatusPill";
import SectionHeader from "@/components/SectionHeader";
import { cn } from "@/lib/utils";

const DOT = {
  normal: "bg-normal",
  watch: "bg-watch",
  alert: "bg-alert",
  maintenance: "bg-maintenance",
};

const GLOW = {
  normal: "shadow-[0_0_0_3px_hsl(var(--normal)/0.18)]",
  watch: "shadow-[0_0_0_3px_hsl(var(--watch)/0.2)]",
  alert: "shadow-[0_0_0_3px_hsl(var(--alert)/0.22)]",
  maintenance: "shadow-[0_0_0_3px_hsl(var(--maintenance)/0.2)]",
};

const LEGEND = [
  { key: "normal", label: "Nominal", shape: "circle", text: "text-normal" },
  { key: "watch", label: "Watch", shape: "diamond", text: "text-watch" },
  { key: "alert", label: "Anomaly", shape: "triangle", text: "text-alert" },
  { key: "maintenance", label: "Maintenance", shape: "square", text: "text-maintenance" },
];

const INDIA_PATH =
  "M30 8 L36 12 L42 9 L48 14 L54 11 L60 16 L66 13 L71 18 L74 26 L70 32 L72 38 L66 42 L62 50 L58 58 L55 66 L50 76 L46 88 L43 100 L39 108 L35 100 L33 88 L29 78 L25 68 L22 58 L18 48 L16 38 L20 30 L22 22 L26 14 Z";

const project = (lat, lng) => ({
  x: ((lng - 67.5) / (98 - 67.5)) * 100,
  y: ((37.5 - lat) / (37.5 - 7.5)) * 100,
});

function LegendGlyph({ shape, className }) {
  return (
    <svg viewBox="0 0 8 8" className={cn("h-2 w-2", className)} aria-hidden="true">
      {shape === "circle" && <circle cx="4" cy="4" r="3" fill="currentColor" />}
      {shape === "diamond" && <path d="M4 0.8 L7.2 4 L4 7.2 L0.8 4 Z" fill="currentColor" />}
      {shape === "triangle" && <path d="M4 0.8 L7.3 7 L0.7 7 Z" fill="currentColor" />}
      {shape === "square" && <rect x="1.1" y="1.1" width="5.8" height="5.8" rx="1" fill="currentColor" />}
    </svg>
  );
}

export default function StationGridMap({ stations = [], selectedId, onSelect }) {
  const selected = stations.find((station) => station.id === selectedId) || null;

  return (
    <section className="panel overflow-hidden">
      <SectionHeader label="Schematic grid" title="Station network">
        <div className="flex flex-wrap items-center gap-3">
          {LEGEND.map((entry) => (
            <span key={entry.key} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <LegendGlyph shape={entry.shape} className={entry.text} />
              {entry.label}
            </span>
          ))}
        </div>
      </SectionHeader>

      <div
        className="relative aspect-[5/6] w-full sm:aspect-[6/5]"
        style={{
          backgroundImage:
            "linear-gradient(to right, hsl(var(--border) / 0.4) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border) / 0.4) 1px, transparent 1px)",
          backgroundSize: "10% 10%",
        }}
      >
        <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path
            d={INDIA_PATH}
            fill="hsl(var(--foreground) / 0.04)"
            stroke="hsl(var(--border-strong))"
            strokeWidth="0.4"
            strokeLinejoin="round"
          />
        </svg>

        {/* Radar range rings + sweep centred on the subcontinent */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[88%] -translate-x-1/2 -translate-y-1/2">
          {[0, 18, 34].map((inset) => (
            <div key={inset} className="absolute rounded-full border border-primary/15" style={{ inset: `${inset}%` }} />
          ))}
          <div className="radar-sweep absolute inset-0 opacity-70" />
        </div>

        {stations.map((station) => {
          const { x, y } = project(station.latitude, station.longitude);
          const active = station.id === selectedId;
          const needsAttention = station.status === "alert" || station.status === "watch";
          return (
            <button
              key={station.id}
              type="button"
              onClick={() => onSelect?.(station.id)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`${station.code} ${station.district} — ${station.status}`}
              title={`${station.code} · ${station.name}`}
            >
              <span className="relative flex items-center justify-center">
                {needsAttention && (
                  <>
                    <span className={cn("absolute h-3 w-3 rounded-full opacity-40 motion-safe:animate-ping", DOT[station.status])} />
                    <span className={cn("absolute h-7 w-7 rounded-full opacity-15 blur-sm", DOT[station.status])} />
                  </>
                )}
                <span
                  className={cn(
                    "relative block rounded-full transition-transform duration-300",
                    DOT[station.status] || DOT.normal,
                    GLOW[station.status] || GLOW.normal,
                    active ? "h-3 w-3 scale-110 ring-2 ring-foreground/50" : "h-2 w-2",
                  )}
                />
              </span>
            </button>
          );
        })}

        <span className="absolute left-4 top-3 text-[9px] font-medium tracking-wide text-muted-foreground/70">North</span>
        <span className="absolute bottom-3 right-4 text-[9px] font-medium tracking-wide text-muted-foreground/70">
          Schematic · not to scale
        </span>

        {selected && (
          <div className="absolute inset-x-4 bottom-4 animate-rise-in rounded-lg border border-border bg-popover/95 p-3 backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="num text-[11px] text-muted-foreground">{selected.code}</p>
                <p className="truncate font-heading text-sm font-semibold text-foreground">{selected.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {selected.district}, {selected.state} · {selected.language}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <StatusPill status={selected.status} />
                <Link
                  to="/stations/$stationId"
                  params={{ stationId: selected.id }}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Open station
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
