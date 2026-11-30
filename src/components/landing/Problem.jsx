import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CloudLightning, ShieldAlert, Wrench } from "lucide-react";
import BorderBeam from "@/components/fx/BorderBeam";
import { Reveal, ScrollReveal } from "@/components/landing/scroll";

function OutcomeCard({ style, tone, icon: Icon, kicker, title, body, route }) {
  const tones = {
    alert: { ring: "bg-alert/10 text-alert ring-alert/30", glow: "hsl(var(--alert))", text: "text-alert" },
    maintenance: { ring: "bg-maintenance/10 text-maintenance ring-maintenance/30", glow: "hsl(var(--maintenance))", text: "text-maintenance" },
  }[tone];
  return (
    <motion.div style={style} className="panel overflow-hidden p-7">
      <BorderBeam color={tones.glow} duration={7} />
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-25 blur-3xl" style={{ background: tones.glow }} />
      <span className={`relative flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${tones.ring}`}>
        <Icon className="h-6 w-6" />
      </span>
      <p className={`relative mt-6 text-[13px] font-medium ${tones.text}`}>{kicker}</p>
      <h3 className="relative mt-1 font-heading text-[26px] font-semibold leading-tight tracking-tight text-foreground">{title}</h3>
      <p className="relative mt-3 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
      <p className="relative mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-1 text-[12px] text-foreground">
        <ShieldAlert className="h-3.5 w-3.5 text-primary" />
        {route}
      </p>
    </motion.div>
  );
}

export default function Problem() {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();
  // The cards only slide together when they sit side by side (md and up); stacked on a phone they stay put.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const reduce = prefersReduced || !wide;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const leftX = useTransform(scrollYProgress, [0, 1], [reduce ? "0%" : "52%", "0%"]);
  const rightX = useTransform(scrollYProgress, [0, 1], [reduce ? "0%" : "-52%", "0%"]);
  const leftRotate = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : 5, reduce ? 0 : -2]);
  const rightRotate = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : -5, reduce ? 0 : 2]);
  const chipScale = useTransform(scrollYProgress, [0, 0.6], [0.85, 1]);
  const chipOpacity = useTransform(scrollYProgress, [0, 0.5], [0, 1]);
  const fork = useTransform(scrollYProgress, [0.15, 0.85], [0, 1]);

  return (
    <section id="problem" className="relative scroll-mt-24 px-5 py-28 sm:px-8 sm:py-40">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-[12px] font-medium text-muted-foreground backdrop-blur-xl">
            <span className="h-1.5 w-1.5 rounded-full bg-watch" />
            The 2 a.m. problem
          </p>
        </Reveal>
        <ScrollReveal
          className="font-heading text-[28px] font-semibold leading-[1.18] tracking-[-0.025em] text-foreground sm:text-[44px]"
          highlight={["cyclone", "dust"]}
          text="A pressure drop at 2 a.m. can mean a cyclone is coming. It can also mean dust on a solar panel. Mistake a storm for a broken sensor and people are put at risk. Mistake a broken sensor for a storm and every alert after it is trusted a little less."
        />
      </div>

      <div ref={ref} className="relative mx-auto mt-24 max-w-5xl">
        <motion.div style={{ scale: chipScale, opacity: chipOpacity }} className="relative z-10 mx-auto w-fit">
          <div className="rounded-2xl border border-primary/40 bg-background/90 px-5 py-3 text-center shadow-[0_0_40px_-6px_hsl(var(--primary)/0.6)] backdrop-blur-xl">
            <p className="text-[11px] text-muted-foreground">One reading at Bhuj Arid</p>
            <p className="num text-[24px] font-semibold text-foreground">991.4 hPa</p>
            <p className="text-[11px] text-muted-foreground">usual average 1006</p>
          </div>
        </motion.div>
        <svg viewBox="0 0 1000 90" preserveAspectRatio="none" className="hidden h-20 w-full md:block" aria-hidden="true">
          <motion.path
            d="M500 0 C500 50, 250 40, 250 90"
            fill="none"
            stroke="hsl(var(--alert))"
            strokeWidth="1.5"
            style={{ pathLength: fork }}
          />
          <motion.path
            d="M500 0 C500 50, 750 40, 750 90"
            fill="none"
            stroke="hsl(var(--maintenance))"
            strokeWidth="1.5"
            style={{ pathLength: fork }}
          />
        </svg>
        <div className="mt-6 grid gap-6 md:mt-0 md:grid-cols-2">
        <OutcomeCard
          style={{ x: leftX, rotate: leftRotate }}
          tone="alert"
          icon={CloudLightning}
          kicker="Truth one"
          title="A real cyclone is coming"
          body="The caretaker hears the wind and sees the trees bend. The district needs a warning, and an officer confirms it before anything goes public."
          route="Routed to the district officer"
        />
        <OutcomeCard
          style={{ x: rightX, rotate: rightRotate }}
          tone="maintenance"
          icon={Wrench}
          kicker="Truth two"
          title="Dust on the solar panel"
          body="The sky is clear and the sensor is failing. The reading is quarantined, never deleted, and a technician gets a repair ticket."
          route="Routed to a repair ticket"
        />
        </div>
      </div>
    </section>
  );
}
