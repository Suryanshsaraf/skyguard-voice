import { Link } from "@tanstack/react-router";
import StatusPill from "@/components/StatusPill";
import { cn } from "@/lib/utils";

const DOT = {
  normal: "bg-emerald-400 shadow-[0_0_0_3px_hsl(160_84%_39%/0.18)]",
  watch: "bg-amber-400 shadow-[0_0_0_3px_hsl(38_94%_56%/0.2)]",
  alert: "bg-rose-500 shadow-[0_0_0_3px_hsl(356_78%_58%/0.22)]",
  maintenance: "bg-violet-400 shadow-[0_0_0_3px_hsl(258_72%_70%/0.2)]",
};

const LEGEND = [
  { key: "normal", label: "Nominal" },
  { key: "watch", label: "Watch" },
  { key: "alert", label: "Anomaly" },
  { key: "maintenance", label: "Maintenance" },
];

const INDIA_PATH =
  "M30 8 L36 12 L42 9 L48 14 L54 11 L60 16 L66 13 L71 18 L74 26 L70 32 L72 38 L66 42 L62 50 L58 58 L55 66 L50 76 L46 88 L43 100 L39 108 L35 100 L33 88 L29 78 L25 68 L22 58 L18 48 L16 38 L20 30 L22 22 L26 14 Z";

const project = (lat, lng) => ({
  x: ((lng - 67.5) / (98 - 67.5)) * 100,
  y: ((37.5 - lat) / (37.5 - 7.5)) * 100,
});

export default function StationGridMap({ stations = [], selectedId, onSelect }) {
  const selected = stations.find((station) => station.id === selectedId) || null;

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <p className="eyebrow">Schematic grid</p>
          <h2 className="mt-1 font-heading text-base font-medium text-foreground">Station network</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {LEGEND.map((entry) => (
            <span key={entry.key} className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              <span className={cn("h-1.5 w-1.5 rounded-full", DOT[entry.key].split(" ")[0])} />
              {entry.label}
            </span>
          ))}
        </div>
      </div>

      <div
        className="relative aspect-[5/6] w-full sm:aspect-[6/5]"
        style={{
          backgroundImage:
            "linear-gradient(to right, hsl(var(--border) / 0.55) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border) / 0.55) 1px, transparent 1px)",
          backgroundSize: "10% 10%",
        }}
      >
        <svg viewBox="0 0 100 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path
            d={INDIA_PATH}
            fill="hsl(var(--foreground) / 0.035)"
            stroke="hsl(var(--border))"
            strokeWidth="0.4"
            strokeLinejoin="round"
          />
        </svg>

        {stations.map((station) => {
          const { x, y } = project(station.latitude, station.longitude);
          const active = station.id === selectedId;
          return (
            <button
              key={station.id}
              type="button"
              onClick={() => onSelect?.(station.id)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 p-2 focus:outline-none"
              aria-label={`${station.code} ${station.district}`}
            >
              <span className="relative flex items-center justify-center">
                {(station.status === "alert" || station.status === "watch") && (
                  <span className={cn("absolute h-3 w-3 animate-ping rounded-full", DOT[station.status]?.split(" ")[0], "opacity-40")} />
                )}
                <span
                  className={cn(
                    "relative block rounded-full transition-transform duration-300",
                    DOT[station.status] || DOT.normal,
                    active ? "h-3 w-3 scale-110 ring-2 ring-foreground/40" : "h-2 w-2",
                  )}
                />
              </span>
            </button>
          );
        })}

        <span className="absolute left-4 top-3 text-[9px] uppercase tracking-[0.24em] text-muted-foreground/70">North</span>
        <span className="absolute bottom-3 right-4 text-[9px] uppercase tracking-[0.24em] text-muted-foreground/70">Schematic · not to scale</span>

        {selected && (
          <div className="absolute bottom-4 left-4 right-4 animate-soft-in rounded-xl border border-border bg-background/90 p-3 backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="num text-[11px] text-muted-foreground">{selected.code}</p>
                <p className="truncate font-heading text-sm font-medium text-foreground">{selected.name}</p>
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
                  Open station →
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}