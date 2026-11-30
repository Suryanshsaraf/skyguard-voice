import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { LayoutDashboard, PhoneCall, Radio, ShieldCheck, TriangleAlert, Wrench } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import TextEffect from "@/components/fx/TextEffect";
import { RadarDisc } from "@/components/landing/Hero";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Stations", icon: Radio },
  { label: "Incidents", icon: TriangleAlert },
  { label: "Maintenance", icon: Wrench },
  { label: "Voice checks", icon: PhoneCall },
  { label: "Admin & QC", icon: ShieldCheck },
];

function ConsoleMock({ stations, incidents }) {
  const live = stations.length > 0;
  const attention = stations.filter((s) => s.status === "alert" || s.status === "watch").length;
  const weather = incidents.filter((i) => i.category === "weather" && i.status !== "closed").length;
  const repairs = stations.filter((s) => s.status === "maintenance").length;
  const tiles = [
    { label: "Stations reporting", value: stations.length, tone: "text-foreground" },
    { label: "Need attention", value: attention, tone: "text-watch" },
    { label: "Weather alerts", value: weather, tone: "text-alert" },
    { label: "In maintenance", value: repairs, tone: "text-maintenance" },
  ];

  return (
    <div className="flex h-full bg-background text-left">
      <aside className="hidden w-44 shrink-0 flex-col border-r border-border/70 bg-sidebar/60 p-3 sm:flex">
        <p className="ink-gradient px-2 pb-4 font-heading text-[13px] font-semibold">SkyGuard</p>
        {NAV.map((item) => (
          <div
            key={item.label}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px]",
              item.active ? "border border-primary/25 bg-primary/10 text-foreground" : "text-muted-foreground",
            )}
          >
            <item.icon className={cn("h-3 w-3", item.active && "text-primary")} />
            {item.label}
          </div>
        ))}
      </aside>
      <div className="min-w-0 flex-1 space-y-3 overflow-hidden p-4">
        <div className="flex items-center justify-between">
          <p className="font-heading text-[16px] font-semibold text-foreground">Weather network overview</p>
          <span className="flex items-center gap-1.5 rounded-full border border-normal/30 bg-normal/10 px-2 py-0.5 text-[9px] text-normal">
            <span className="h-1 w-1 rounded-full bg-normal" />
            {live ? "Live demo network" : "Sample view"}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="rounded-lg border border-border/70 bg-card/70 p-2.5">
              <p className="text-[9px] text-muted-foreground">{tile.label}</p>
              <p className={cn("num mt-1 text-[20px] font-semibold leading-none", tile.tone)}>{tile.value}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-[0.9fr_1.1fr]">
          <div className="hidden items-center justify-center rounded-lg border border-border/70 bg-card/50 p-3 md:flex">
            <div className="w-full max-w-[230px]">
              <RadarDisc stations={stations} compact />
            </div>
          </div>
          <div className="rounded-lg border border-border/70 bg-card/50">
            <p className="border-b border-border/70 px-3 py-2 text-[11px] font-semibold text-foreground">Latest incidents</p>
            <ul className="divide-y divide-border/60">
              {incidents.slice(0, 5).map((incident) => (
                <li key={incident.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-foreground">{incident.title}</p>
                    <p className="num text-[9px] text-muted-foreground">{incident.reference}</p>
                  </div>
                  <StatusPill status={incident.category} className="shrink-0 text-[9px]" />
                </li>
              ))}
              {incidents.length === 0 && <li className="px-3 py-6 text-center text-[11px] text-muted-foreground">Incidents appear here as caretakers reply.</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Showcase({ stations = [], incidents = [] }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const rotateX = useTransform(scrollYProgress, [0, 0.45], [reduce ? 0 : 24, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.45], [reduce ? 1 : 0.86, 1]);
  const titleY = useTransform(scrollYProgress, [0, 0.45], [reduce ? 0 : 60, 0]);
  const glowOpacity = useTransform(scrollYProgress, [0.15, 0.45], [0, 1]);

  return (
    <section ref={ref} className="relative px-4 py-24 sm:px-8 sm:py-32">
      <motion.div style={{ y: titleY }} className="mx-auto max-w-3xl text-center">
        <p className="text-[13px] font-medium text-primary">The console</p>
        <TextEffect
          as="h2"
          className="mt-3 font-heading text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[56px]"
          segmentClassName="ink-gradient pb-1"
        >
          One calm screen for the whole network
        </TextEffect>
        <p className="mx-auto mt-4 max-w-[56ch] text-[16px] leading-relaxed text-muted-foreground">
          Officers see what needs a decision right now. Technicians see their repair queue. Admins see the health of every
          station and the trail behind every choice.
        </p>
      </motion.div>

      <div className="relative mx-auto mt-14 max-w-6xl" style={{ perspective: "1200px" }}>
        <motion.div
          style={{ opacity: glowOpacity }}
          className="pointer-events-none absolute inset-x-[10%] -bottom-10 top-[20%] rounded-full bg-primary/25 blur-[90px]"
        />
        <motion.div
          style={{ rotateX, scale, transformOrigin: "50% 0%" }}
          className="relative rounded-[28px] border border-border-strong/80 bg-card/60 p-2 shadow-[0_40px_120px_-30px_hsl(0_0%_0%/0.9),inset_0_1px_0_hsl(0_0%_100%/0.06)] backdrop-blur-xl sm:p-3"
        >
          <div className="mb-2 flex items-center gap-1.5 px-2 pt-1">
            <span className="h-2.5 w-2.5 rounded-full bg-alert/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-watch/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-normal/70" />
            <span className="mx-auto rounded-full border border-border bg-background/60 px-4 py-0.5 text-[10px] text-muted-foreground">
              SkyGuard Voice · network overview
            </span>
          </div>
          <div className="h-[26rem] overflow-hidden rounded-[20px] border border-border/70 sm:h-[34rem]">
            <ConsoleMock stations={stations} incidents={incidents} />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
