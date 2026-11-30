import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, PhoneCall, Radar as RadarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import TextEffect from "@/components/fx/TextEffect";
import Particles from "@/components/fx/Particles";
import Rain from "@/components/fx/Rain";
import { Magnetic, Spotlight, TextLoop } from "@/components/landing/scroll";
import { cn } from "@/lib/utils";

const DOT = { normal: "bg-normal", watch: "bg-watch", alert: "bg-alert", maintenance: "bg-maintenance" };

const project = (lat, lng) => ({
  x: 16 + ((lng - 67.5) / (98 - 67.5)) * 68,
  y: 12 + ((37.5 - lat) / (37.5 - 7.5)) * 76,
});

function FloatChip({ className, delay = 0, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
      transition={{
        opacity: { delay, duration: 0.6 },
        scale: { delay, duration: 0.6 },
        y: { delay: delay + 0.6, duration: 5, repeat: Infinity, ease: "easeInOut" },
      }}
      className={cn(
        "absolute z-10 rounded-xl border border-border/80 bg-card/80 px-3 py-2 text-[11px] shadow-[0_12px_40px_-12px_hsl(0_0%_0%/0.6)] backdrop-blur-xl",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

export function RadarDisc({ stations = [], compact = false }) {
  return (
    <div className="relative aspect-square w-full max-w-[520px]">
      {/* Compass bezel with degree ticks */}
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle cx="100" cy="100" r="98" fill="none" stroke="hsl(var(--primary) / 0.35)" strokeWidth="0.6" />
        {Array.from({ length: 72 }).map((_, i) => (
          <line
            key={i}
            x1="100"
            y1={i % 6 === 0 ? 3 : 5}
            x2="100"
            y2="8"
            stroke="hsl(var(--primary) / 0.45)"
            strokeWidth={i % 6 === 0 ? 0.8 : 0.4}
            transform={`rotate(${i * 5} 100 100)`}
          />
        ))}
        {[
          ["N", 100, 16],
          ["E", 186, 102],
          ["S", 100, 189],
          ["W", 14, 102],
        ].map(([label, x, y]) => (
          <text key={label} x={x} y={y} textAnchor="middle" fontSize="6" fill="hsl(var(--primary) / 0.8)" fontFamily="var(--font-mono)">
            {label}
          </text>
        ))}
      </svg>
      <div className="absolute inset-[6%] overflow-hidden rounded-full border border-primary/20 bg-[radial-gradient(circle,hsl(var(--primary)/0.12),transparent_70%)]">
        {[16, 32].map((inset) => (
          <div key={inset} className="absolute rounded-full border border-primary/15" style={{ inset: `${inset}%` }} />
        ))}
        <div className="absolute inset-x-0 top-1/2 h-px bg-primary/15" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-primary/15" />
        <div className="radar-sweep absolute inset-0" />
        {stations.map((station) => {
          const { x, y } = project(station.latitude, station.longitude);
          const hot = station.status === "alert" || station.status === "watch";
          return (
            <span key={station.id} className="group absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
              {hot && (
                <span className={cn("absolute rounded-full opacity-40 motion-safe:animate-ping", compact ? "-inset-1" : "-inset-2", DOT[station.status])} />
              )}
              <span className={cn("relative block rounded-full ring-2 ring-background", compact ? "h-1.5 w-1.5" : "h-2.5 w-2.5", DOT[station.status] || DOT.normal)} />
              {!compact && (
                <span className="num absolute left-4 top-1/2 -translate-y-1/2 whitespace-nowrap text-[9px] text-muted-foreground opacity-70">
                  {station.code}
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function Hero({ stations }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -140]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const radarScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 0.72]);
  const radarRotate = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -30]);

  return (
    <section ref={ref} className="relative flex min-h-[100svh] items-center overflow-hidden pb-16 pt-28">
      <Spotlight className="-left-[30%] -top-[40%] h-[150%] w-[140%] lg:-left-[10%] lg:-top-[30%] lg:w-[90%]" />
      <div className="line-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_70%_40%,#000_5%,transparent_65%)]" />
      <Particles className="pointer-events-none absolute inset-0 h-full w-full" density={0.00006} />
      <Rain count={34} />

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.08fr_0.92fr]"
      >
        <div className="space-y-7">
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-[12px] font-medium text-primary backdrop-blur-xl"
          >
            <RadarIcon className="h-3.5 w-3.5" />
            Voice-first triage for India&apos;s automatic weather stations
          </motion.p>

          <TextEffect
            as="h1"
            className="font-heading text-[44px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-[66px] lg:text-[80px]"
            segmentClassName="ink-gradient pb-2"
          >
            Is it a cyclone, or a dusty sensor?
          </TextEffect>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.7 }}
            className="max-w-[54ch] text-[17px] leading-relaxed text-muted-foreground"
          >
            When a remote station reports something strange, SkyGuard Voice phones the caretaker who lives beside it and asks
            what they see, in{" "}
            <TextLoop
              items={["हिन्दी", "मराठी", "தமிழ்", "English"]}
              className="min-w-[4.5ch] font-semibold text-foreground"
            />
            . Their answer becomes a decision officers can trust.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.7 }}
            className="flex flex-wrap items-center gap-3"
          >
            <Magnetic>
              <Button asChild className="h-12 rounded-full px-6 text-[15px]">
                <Link to="/overview">
                  <PhoneCall className="h-4 w-4" />
                  Open the console
                </Link>
              </Button>
            </Magnetic>
            <Button asChild variant="outline" className="h-12 rounded-full px-6 text-[15px]">
              <a href="#how">See how it works</a>
            </Button>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1, duration: 0.8 }}
            className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted-foreground"
          >
            {["Four Indian languages", "Any 2G phone, no app", "Every decision audited"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
                {item}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto w-full max-w-[520px]"
        >
          <motion.div style={{ scale: radarScale, rotate: radarRotate }}>
            <RadarDisc stations={stations} />
          </motion.div>
          <FloatChip className="-left-2 top-[12%] sm:-left-8" delay={1.1}>
            <p className="text-muted-foreground">Pressure · Bhuj Arid</p>
            <p className="num mt-0.5 text-[15px] font-semibold text-alert">991.4 hPa</p>
            <p className="text-[10px] text-muted-foreground">usual average 1006</p>
          </FloatChip>
          <FloatChip className="-right-2 top-[46%] sm:-right-6" delay={1.4}>
            <p className="text-muted-foreground">Caretaker said</p>
            <p className="mt-0.5 max-w-[150px] font-medium text-foreground">“pressure sensor kharab hai, baarish nahi hui”</p>
          </FloatChip>
          <FloatChip className="bottom-[6%] left-[8%]" delay={1.7}>
            <p className="flex items-center gap-1.5 font-semibold text-maintenance">
              <span className="h-1.5 w-1.5 rounded-[1px] bg-maintenance" />
              Sensor fault · 79%
            </p>
            <p className="text-[10px] text-muted-foreground">Repair ticket opened, no public alert</p>
          </FloatChip>
        </motion.div>
      </motion.div>

      <motion.a
        href="#problem"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        Scroll
        <span className="flex h-9 w-5 justify-center rounded-full border border-border-strong pt-1.5">
          <motion.span
            animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="h-1.5 w-1 rounded-full bg-primary"
          />
        </span>
        <ArrowDown className="sr-only" />
      </motion.a>
    </section>
  );
}
