import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { AudioLines, Check, GitBranch, Lock, PhoneCall, ScanSearch, Wrench } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import SeverityMeter from "@/components/SeverityMeter";
import RadialGauge from "@/components/fx/RadialGauge";
import BorderBeam from "@/components/fx/BorderBeam";
import Waveform from "@/components/fx/Waveform";
import { useTypewriter } from "@/components/landing/scroll";
import { buildPrompt, classifyReply, SCENARIOS, TECHNICIAN_VOICE_PRESETS } from "@/lib/skyguard";
import { cn } from "@/lib/utils";

// One illustrative case, run through the product's real prompt builder and reply classifier.
const CASE_STATION = { name: "Bhuj Arid", code: "BHJ-07", caretaker_name: "Harish Jadeja" };
const CASE_ANOMALY = { parameter: "pressure", value: 991.4, baseline: 1006.2 };
const CASE_REPLY = SCENARIOS.hindi.find((s) => s.key === "fault")?.text || "pressure sensor kharab hai, baarish nahi hui.";

const STEPS = [
  {
    icon: ScanSearch,
    title: "The station flags itself",
    body: "Every reading is compared with the station's own 24-hour history, checked for a stuck or drifting sensor, and set against neighbours within 600 km.",
  },
  {
    icon: PhoneCall,
    title: "The caretaker's phone rings",
    body: "An ordinary voice call in their own language. No app and no data plan; a 2G handset is enough. Two unanswered attempts escalate to a supervisor.",
  },
  {
    icon: AudioLines,
    title: "Their words become facts",
    body: "Spoken or keypad answers are parsed for weather and equipment words, including code-switched speech and negations like “baarish nahi”.",
  },
  {
    icon: GitBranch,
    title: "Each case reaches the right desk",
    body: "Real weather waits for a district officer's approval. A fault quarantines the reading and opens a repair ticket. Anything unclear goes to human review.",
  },
  {
    icon: Wrench,
    title: "People close the loop, on the record",
    body: "Technicians resolve tickets by dictating a repair note. Every action lands in an append-only audit log that nobody can edit.",
  },
];

/* ---------------------------------------------- vignettes ---------------------------------------------- */

function Frame({ children, className, beam }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
      exit={{ opacity: 0, y: -24, scale: 0.97, filter: "blur(8px)" }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className={cn("panel absolute inset-0 overflow-hidden p-5 sm:p-6", className)}
    >
      {beam && <BorderBeam color={beam} duration={5} />}
      {children}
    </motion.div>
  );
}

function DetectVignette() {
  const points = useMemo(() => {
    const out = [];
    for (let i = 0; i <= 36; i += 1) {
      const x = 10 + i * 10.5;
      let y = 70 + Math.sin(i * 0.9) * 4 + Math.cos(i * 0.37) * 3;
      if (i > 30) y = 70 + (i - 30) ** 1.9 * 4.2;
      out.push([x, y]);
    }
    return out;
  }, []);
  const d = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = points[points.length - 1];

  return (
    <Frame beam="hsl(var(--alert))">
      <div className="flex items-center justify-between">
        <div>
          <p className="num text-[11px] text-muted-foreground">BHJ-07 · Bhuj Arid</p>
          <p className="font-heading text-[16px] font-semibold text-foreground">Pressure, last 36 hours</p>
        </div>
        <SeverityMeter severity="high" />
      </div>
      <svg viewBox="0 0 400 200" className="mt-4 h-[150px] w-full overflow-visible sm:h-[230px]">
        {[30, 70, 110, 150, 190].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="hsl(var(--border))" strokeDasharray="3 6" />
        ))}
        <line x1="0" x2="400" y1="70" y2="70" stroke="hsl(var(--primary) / 0.5)" strokeDasharray="6 5" />
        <text x="4" y="62" fontSize="10" fill="hsl(var(--muted-foreground))">usual average 1006 hPa</text>
        <motion.path
          d={d}
          fill="none"
          stroke="hsl(var(--chart-pressure))"
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.6, ease: "easeInOut" }}
          style={{ filter: "drop-shadow(0 0 6px hsl(var(--chart-pressure) / 0.6))" }}
        />
        <motion.g initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.5, duration: 0.4 }} style={{ transformOrigin: `${lx}px ${ly}px` }}>
          <circle cx={lx} cy={ly} r="14" fill="hsl(var(--alert) / 0.2)" className="motion-safe:animate-ping" style={{ transformOrigin: `${lx}px ${ly}px` }} />
          <circle cx={lx} cy={ly} r="5" fill="hsl(var(--alert))" stroke="hsl(var(--card))" strokeWidth="2" />
        </motion.g>
      </svg>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.7 }}
        className="absolute right-6 top-[44%] rounded-lg border border-alert/40 bg-background/90 px-3 py-2 text-[11px] backdrop-blur-xl"
      >
        <p className="num text-[15px] font-semibold text-alert">991.4 hPa</p>
        <p className="text-muted-foreground">Outside its own 24-hour range</p>
      </motion.div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {["24-hour z-score: outside range", "Flatline & drift: sensor is live", "Neighbours in 600 km: steady"].map((label, i) => (
          <motion.p
            key={label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.9 + i * 0.15 }}
            className="well flex items-center gap-2 px-3 py-2 text-[11.5px] text-foreground"
          >
            <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
            {label}
          </motion.p>
        ))}
      </div>
    </Frame>
  );
}

function CallVignette() {
  const prompt = useMemo(() => buildPrompt({ language: "hindi", station: CASE_STATION, anomaly: CASE_ANOMALY }), []);
  return (
    <Frame beam="hsl(var(--normal))">
      <div className="flex items-center gap-4">
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-normal/15 text-normal ring-1 ring-normal/40">
          <span className="absolute inset-0 rounded-full ring-2 ring-normal/40 motion-safe:animate-ring-pulse" />
          <span className="absolute inset-0 rounded-full ring-2 ring-normal/30 motion-safe:animate-ring-pulse [animation-delay:0.6s]" />
          <PhoneCall className="h-6 w-6" />
        </span>
        <div>
          <p className="font-heading text-[18px] font-semibold text-foreground">Harish Jadeja</p>
          <p className="text-[12px] text-muted-foreground">Caretaker · Bhuj Arid · Hindi · connected</p>
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-border/70 bg-background/50 px-4 py-3">
        <Waveform active bars={44} className="h-10 justify-between" />
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.8 }}
        className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.07] p-4 text-[13.5px] leading-relaxed text-foreground"
      >
        {prompt.text}
      </motion.p>
      <div className="mt-4 flex flex-wrap gap-2">
        {prompt.menu.map((option, i) => (
          <motion.span
            key={option.digit}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 + i * 0.1 }}
            className="flex items-center gap-2 rounded-full border border-border bg-card/70 py-1 pl-1 pr-3 text-[11.5px] text-muted-foreground"
          >
            <span className="num flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-[12px] font-semibold text-foreground">
              {option.digit}
            </span>
            {option.label}
          </motion.span>
        ))}
      </div>
    </Frame>
  );
}

function highlight(text, keywords) {
  if (!keywords.length) return text;
  const escaped = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return parts.map((part, i) =>
    keywords.some((k) => k.toLowerCase() === part.toLowerCase()) ? (
      <mark key={i} className="rounded bg-maintenance/20 px-1 text-maintenance">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function UnderstandVignette() {
  const result = useMemo(() => classifyReply(CASE_REPLY), []);
  const { shown, done } = useTypewriter(CASE_REPLY, { speed: 38 });
  const facts = [
    ["Observed weather", result.extractedFacts?.observedWeather],
    ["Equipment status", result.extractedFacts?.equipmentStatus],
    ["Power & wiring", result.extractedFacts?.powerStatus],
  ];
  return (
    <Frame beam="hsl(var(--maintenance))">
      <p className="text-[12px] font-medium text-muted-foreground">Caretaker said, in Hindi with English words mixed in</p>
      <p className="mt-2 min-h-[56px] font-heading text-[20px] font-medium leading-snug tracking-tight text-foreground sm:text-[24px]">
        “{done ? highlight(CASE_REPLY, result.keywords || []) : shown}
        {!done && <span className="ml-0.5 inline-block h-6 w-[2px] translate-y-1 bg-primary motion-safe:animate-pulse" />}”
      </p>
      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mt-5 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {facts.map(([label, value], i) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.12 }}
                  className="well p-2.5 sm:p-3"
                >
                  <p className="text-[10px] text-muted-foreground sm:text-[10.5px]">{label}</p>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-foreground sm:text-[12px]">{value}</p>
                </motion.div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-maintenance/30 bg-maintenance/10 p-4">
              <div>
                <StatusPill status={result.outcome} className="px-2.5 py-1 text-[12px]" />
                <p className="mt-2 text-[12px] text-muted-foreground">
                  Negation caught: <span className="font-medium text-foreground">“{result.extractedFacts?.negationsDetected?.join(", ")}”</span>
                </p>
              </div>
              <RadialGauge value={result.confidence} size={76} stroke={6} label="Confidence" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Frame>
  );
}

function RouteVignette() {
  const reduce = useReducedMotion();
  const branches = [
    { d: "M150 0 C150 90, 50 70, 50 160", tone: "hsl(var(--alert))", active: false },
    { d: "M150 0 C150 60, 150 100, 150 160", tone: "hsl(var(--maintenance))", active: true },
    { d: "M150 0 C150 90, 250 70, 250 160", tone: "hsl(var(--watch))", active: false },
  ];
  const nodes = [
    { title: "District officer", body: "Approves any public alert", status: "weather" },
    { title: "Repair ticket", body: "Reading quarantined, raw data kept", status: "fault" },
    { title: "Human review", body: "Low confidence or no answer", status: "review" },
  ];
  return (
    <Frame>
      <div className="mx-auto flex h-full max-w-[560px] flex-col">
        <div className="mx-auto shrink-0 rounded-xl border border-primary/40 bg-background/90 px-4 py-2.5 text-center shadow-[0_0_30px_-8px_hsl(var(--primary)/0.7)]">
          <p className="text-[11px] text-muted-foreground">Caretaker reply</p>
          <p className="text-[13px] font-semibold text-foreground">Sensor fault · 79%</p>
        </div>
        <svg viewBox="0 0 300 160" preserveAspectRatio="none" className="min-h-[90px] w-full flex-1" aria-hidden="true">
          {branches.map((branch, i) => (
            <g key={branch.d}>
              <motion.path
                d={branch.d}
                fill="none"
                stroke={branch.tone}
                strokeOpacity={branch.active ? 1 : 0.4}
                strokeWidth={branch.active ? 2.4 : 1.4}
                strokeDasharray={branch.active ? undefined : "4 5"}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.2 + i * 0.15, duration: 0.9, ease: "easeInOut" }}
              />
              {branch.active && !reduce && (
                <circle r="3.5" fill={branch.tone}>
                  <animateMotion dur="1.6s" repeatCount="indefinite" path={branch.d} />
                </circle>
              )}
            </g>
          ))}
        </svg>
        <div className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
          {nodes.map((node, i) => (
            <motion.div
              key={node.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 + i * 0.12 }}
              className={cn(
                "relative overflow-hidden rounded-xl border p-3",
                node.status === "fault" ? "border-maintenance/50 bg-maintenance/10" : "border-border/70 bg-background/50 opacity-70",
              )}
            >
              {node.status === "fault" && <BorderBeam color="hsl(var(--maintenance))" duration={4} />}
              <StatusPill status={node.status} className="text-[10px]" />
              <p className="mt-2 text-[13px] font-semibold text-foreground">{node.title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{node.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

function ResolveVignette() {
  const note = TECHNICIAN_VOICE_PRESETS[1];
  const { shown, done } = useTypewriter(note, { speed: 24 });
  const log = [
    ["21:40", "Anomaly flagged", "Pressure 991.4 hPa at BHJ-07"],
    ["21:41", "Voice check placed", "Hindi · caretaker answered"],
    ["21:42", "Reply classified", "Sensor fault · 79% · reading quarantined"],
    ["21:42", "Repair ticket opened", "Assigned to the field team"],
    ["09:15", "Ticket resolved by voice", "Technician repair note recorded"],
  ];
  return (
    <Frame beam="hsl(var(--normal))">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="num text-[11px] text-muted-foreground">Repair ticket · BHJ-07</p>
          <p className="font-heading text-[16px] font-semibold text-foreground">Sensor fault at Bhuj Arid</p>
        </div>
        <motion.span key={done ? "resolved" : "assigned"} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <StatusPill status={done ? "resolved" : "assigned"} />
        </motion.span>
      </div>
      <div className="mt-4 rounded-xl border border-border/70 bg-background/50 p-3">
        <div className="flex items-center gap-3">
          <Waveform active={!done} bars={30} className="h-7 flex-1 justify-between" tone={done ? "bg-normal" : "bg-primary"} />
          <span className="text-[11px] font-medium text-muted-foreground">{done ? "Note saved" : "Dictating…"}</span>
        </div>
        <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-foreground">{shown}</p>
      </div>
      <p className="mt-5 flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
        <Lock className="h-3.5 w-3.5 text-normal" /> Append-only audit log
      </p>
      <ol className="relative mt-2 space-y-1.5 border-l border-border/70 pl-4">
        {log.map(([time, title, detail], i) => (
          <motion.li
            key={title}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.12 }}
            className="relative flex items-baseline gap-3 text-[12px]"
          >
            <span className={cn("absolute -left-[19.5px] top-1.5 h-1.5 w-1.5 rounded-full", i === log.length - 1 ? "bg-normal" : "bg-border-strong")} />
            <span className="num w-10 shrink-0 text-muted-foreground">{time}</span>
            <span className="font-medium text-foreground">{title}</span>
            <span className="hidden truncate text-muted-foreground sm:inline">{detail}</span>
          </motion.li>
        ))}
      </ol>
    </Frame>
  );
}

const VIGNETTES = [DetectVignette, CallVignette, UnderstandVignette, RouteVignette, ResolveVignette];

/* ---------------------------------------------- section ---------------------------------------------- */

export default function HowItWorks() {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (value) => {
    setActive(Math.min(STEPS.length - 1, Math.max(0, Math.floor(value * STEPS.length))));
  });

  const jumpTo = (index) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + travel * ((index + 0.15) / STEPS.length) });
  };

  const Vignette = VIGNETTES[active];

  return (
    <section id="how" ref={ref} className="relative scroll-mt-0" style={{ height: `${STEPS.length * 95 + 30}vh` }}>
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-5 pt-16 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12 lg:pt-12">
          <div>
            <p className="text-[13px] font-medium text-primary">How it works</p>
            <h2 className="ink-gradient mt-2 font-heading text-[26px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[38px] xl:text-[44px]">
              From a strange reading to a signed-off decision
            </h2>

            {/* Desktop: the full step list with a tracing rail */}
            <div className="relative mt-6 hidden lg:block">
              <div className="absolute bottom-3 left-[17px] top-3 w-px bg-border" />
              <motion.div
                style={{ scaleY: scrollYProgress }}
                className="absolute bottom-3 left-[17px] top-3 w-px origin-top bg-gradient-to-b from-primary via-info to-primary shadow-[0_0_10px_hsl(var(--primary))]"
              />
              <ol className="space-y-1">
                {STEPS.map((step, i) => {
                  const Icon = step.icon;
                  const on = i === active;
                  return (
                    <li key={step.title}>
                      <button
                        type="button"
                        onClick={() => jumpTo(i)}
                        className={cn(
                          "relative flex w-full gap-4 rounded-xl px-2 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          on ? "bg-primary/[0.07]" : "hover:bg-secondary/50",
                        )}
                      >
                        <span
                          className={cn(
                            "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 transition-all duration-500",
                            on
                              ? "bg-primary text-primary-foreground ring-primary shadow-[0_0_24px_-2px_hsl(var(--primary))]"
                              : i < active
                                ? "bg-primary/15 text-primary ring-primary/30"
                                : "bg-card text-muted-foreground ring-border",
                          )}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <span className="min-w-0">
                          <span className={cn("block pt-1.5 font-heading text-[16px] font-semibold transition-colors", on ? "text-foreground" : "text-muted-foreground")}>
                            <span className="num mr-2 text-[12px] font-normal text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                            {step.title}
                          </span>
                          <motion.span
                            initial={false}
                            animate={{ height: on ? "auto" : 0, opacity: on ? 1 : 0 }}
                            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                            className="block overflow-hidden text-[13.5px] leading-relaxed text-muted-foreground"
                          >
                            <span className="block pt-1">{step.body}</span>
                          </motion.span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Mobile: the active step only, with progress dots */}
            <div className="mt-5 lg:hidden">
              <div className="flex gap-1.5">
                {STEPS.map((step, i) => (
                  <span key={step.title} className={cn("h-1 flex-1 rounded-full transition-colors", i <= active ? "bg-primary" : "bg-border")} />
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={active} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mt-4">
                  <p className="num text-[11px] text-muted-foreground">Step {String(active + 1).padStart(2, "0")}</p>
                  <p className="font-heading text-[18px] font-semibold text-foreground">{STEPS[active].title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{STEPS[active].body}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="relative h-[450px] sm:h-[460px]">
            <div className="pointer-events-none absolute inset-6 rounded-full bg-primary/15 blur-[80px]" />
            <AnimatePresence>
              <Vignette key={active} />
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
