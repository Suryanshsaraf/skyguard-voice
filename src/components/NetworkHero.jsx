import { motion } from "framer-motion";
import TextEffect from "@/components/fx/TextEffect";
import Rain from "@/components/fx/Rain";
import Particles from "@/components/fx/Particles";
import BorderBeam from "@/components/fx/BorderBeam";
import { cn } from "@/lib/utils";

const STATUS = [
  { key: "alert", label: "Alert", bar: "bg-alert", dot: "bg-alert" },
  { key: "watch", label: "Watch", bar: "bg-watch", dot: "bg-watch" },
  { key: "maintenance", label: "Maintenance", bar: "bg-maintenance", dot: "bg-maintenance" },
  { key: "normal", label: "Nominal", bar: "bg-normal", dot: "bg-normal" },
];

const DOT = { normal: "bg-normal", watch: "bg-watch", alert: "bg-alert", maintenance: "bg-maintenance" };

// India's lat/long box squeezed into the radar disc.
const project = (lat, lng) => ({
  x: 14 + ((lng - 67.5) / (98 - 67.5)) * 72,
  y: 10 + ((37.5 - lat) / (37.5 - 7.5)) * 80,
});

function Radar({ stations }) {
  return (
    <div className="relative aspect-square w-full max-w-[240px]">
      <div className="absolute inset-0 rounded-full border border-primary/25 bg-[radial-gradient(circle,hsl(var(--primary)/0.10),transparent_70%)]" />
      {[0.25, 0.5, 0.75].map((inset) => (
        <div
          key={inset}
          className="absolute rounded-full border border-primary/25"
          style={{ inset: `${inset * 50}%` }}
        />
      ))}
      <div className="absolute inset-x-0 top-1/2 h-px bg-primary/15" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-primary/15" />
      <div className="radar-sweep absolute inset-0" />
      {stations.map((station) => {
        const { x, y } = project(station.latitude, station.longitude);
        const hot = station.status === "alert" || station.status === "watch";
        return (
          <span key={station.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
            {hot && <span className={cn("absolute -inset-1.5 rounded-full opacity-50 motion-safe:animate-ping", DOT[station.status])} />}
            <span className={cn("relative block h-2 w-2 rounded-full shadow-[0_0_10px_currentColor]", DOT[station.status] || DOT.normal)} />
          </span>
        );
      })}
      <span className="absolute left-1/2 top-1 -translate-x-1/2 text-[9px] font-medium text-primary/70">N</span>
    </div>
  );
}

export default function NetworkHero({ stations = [], openAnomalies = 0, children }) {
  const total = stations.length || 1;
  const counts = Object.fromEntries(STATUS.map((s) => [s.key, stations.filter((st) => st.status === s.key).length]));
  const attention = counts.alert + counts.watch;

  return (
    <section className="panel relative overflow-hidden p-0">
      <BorderBeam duration={9} />
      <div className="line-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_70%_40%,#000_10%,transparent_70%)]" />
      <Particles className="pointer-events-none absolute inset-0 h-full w-full" />
      <Rain count={26} />
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />

      <div className="relative grid items-center gap-6 p-5 sm:px-7 sm:py-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-3.5">
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary backdrop-blur-xl"
          >
            <span className="live-dot">
              <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-70 motion-safe:animate-ping" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            Operations · demo telemetry
          </motion.p>

          <TextEffect
            as="h1"
            className="font-heading text-[30px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[40px] xl:text-[44px]"
            segmentClassName="ink-gradient pb-1"
          >
            Weather network overview
          </TextEffect>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="max-w-[58ch] text-[14px] leading-relaxed text-muted-foreground"
          >
            Every flagged reading becomes a phone call. Caretakers confirm what is happening on the ground, so a real
            storm is never dismissed as a broken sensor — and a dusty panel never triggers a district alert.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="space-y-2.5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[13px] font-medium text-foreground">
                {attention > 0 ? (
                  <>
                    <span className="text-watch">{attention}</span> of {stations.length} stations need attention ·{" "}
                    <span className="text-foreground">{openAnomalies}</span> open anomalies
                  </>
                ) : (
                  "All stations nominal"
                )}
              </p>
              <p className="eyebrow hidden sm:block">Network health</p>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-secondary ring-1 ring-border">
              {STATUS.map((status, i) =>
                counts[status.key] ? (
                  <motion.span
                    key={status.key}
                    className={cn("h-full", status.bar)}
                    initial={{ width: 0 }}
                    animate={{ width: `${(counts[status.key] / total) * 100}%` }}
                    transition={{ delay: 0.6 + i * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  />
                ) : null,
              )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {STATUS.map((status) => (
                <span key={status.key} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
                  {status.label}
                  <span className="num text-foreground">{counts[status.key]}</span>
                </span>
              ))}
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="hidden justify-center lg:flex"
        >
          <Radar stations={stations} />
        </motion.div>
      </div>

      {children && (
        <div className="relative flex flex-wrap items-center gap-2 border-t border-border/70 bg-background/30 px-5 py-2.5 backdrop-blur-xl sm:px-7">
          <p className="mr-auto text-[11px] font-medium text-muted-foreground">Simulator & detector</p>
          {children}
        </div>
      )}
    </section>
  );
}
