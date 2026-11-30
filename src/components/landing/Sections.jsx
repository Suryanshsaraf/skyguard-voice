import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  CircleSlash,
  Gavel,
  HardHat,
  Lock,
  MapPinned,
  PhoneMissed,
  PhoneCall,
  Radar,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import TextEffect from "@/components/fx/TextEffect";
import { InViewNumber, Lamp, Magnetic, Reveal, Tilt, VelocityMarquee } from "@/components/landing/scroll";
import { DEFAULT_DETECTION_CONFIG, LANGUAGES, LANGUAGE_KEYS, SCENARIOS } from "@/lib/skyguard";
import { navFor, ROLE_LABELS } from "@/lib/roles";
import { cn } from "@/lib/utils";

function SectionIntro({ kicker, title, body, center = false }) {
  return (
    <div className={cn("max-w-3xl", center && "mx-auto text-center")}>
      <Reveal>
        <p className="text-[13px] font-medium text-primary">{kicker}</p>
      </Reveal>
      <TextEffect
        as="h2"
        className="mt-3 font-heading text-[32px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[52px]"
        segmentClassName="ink-gradient pb-1"
      >
        {title}
      </TextEffect>
      {body && (
        <Reveal delay={0.15}>
          <p className={cn("mt-4 max-w-[58ch] text-[16px] leading-relaxed text-muted-foreground", center && "mx-auto")}>{body}</p>
        </Reveal>
      )}
    </div>
  );
}

/* ----------------------------------------------- languages ----------------------------------------------- */

export function Languages() {
  const phrases = LANGUAGE_KEYS.flatMap((key) => (SCENARIOS[key] || []).map((s) => ({ ...s, language: key })));
  const rowA = phrases.filter((_, i) => i % 2 === 0);
  const rowB = phrases.filter((_, i) => i % 2 === 1);

  const Chip = ({ phrase }) => (
    <span className="flex shrink-0 items-center gap-3 rounded-2xl border border-border/80 bg-card/70 px-5 py-3.5 backdrop-blur-xl">
      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{LANGUAGES[phrase.language].label}</span>
      <span className="text-[16px] text-foreground">{phrase.text}</span>
    </span>
  );

  return (
    <section id="languages" className="relative scroll-mt-24 py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionIntro
          kicker="Languages"
          title="It speaks the caretaker's language"
          body="The call is placed in the station's own language, and the reply can be spoken or keyed in. Mixed Hindi and English, like most people actually speak, is understood too."
        />
        <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
          {LANGUAGE_KEYS.map((key, i) => (
            <Reveal key={key} delay={i * 0.08}>
              <Tilt className="panel group h-full overflow-hidden p-6">
                <div className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-primary/20 blur-2xl transition-opacity duration-500 group-hover:opacity-100 sm:opacity-40" />
                <p className="relative font-heading text-[40px] font-semibold leading-none text-foreground sm:text-[48px]">{LANGUAGES[key].native}</p>
                <p className="relative mt-3 text-[13px] text-muted-foreground">
                  {LANGUAGES[key].label} · <span className="num">{LANGUAGES[key].speech}</span>
                </p>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
      <div className="relative mt-14 space-y-4 [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
        <VelocityMarquee baseVelocity={-1.6}>
          {rowA.map((phrase) => (
            <Chip key={`${phrase.language}-${phrase.key}`} phrase={phrase} />
          ))}
        </VelocityMarquee>
        <VelocityMarquee baseVelocity={1.6}>
          {rowB.map((phrase) => (
            <Chip key={`${phrase.language}-${phrase.key}`} phrase={phrase} />
          ))}
        </VelocityMarquee>
      </div>
    </section>
  );
}

/* ------------------------------------------------ numbers ------------------------------------------------ */

export function Numbers() {
  const stats = [
    { value: LANGUAGE_KEYS.length, label: "languages a caretaker can answer in" },
    { value: DEFAULT_DETECTION_CONFIG.neighborRadiusKm, suffix: " km", label: "radius of the neighbour check" },
    { value: DEFAULT_DETECTION_CONFIG.zThreshold, decimals: 1, prefix: "|z| ≥ ", label: "deviation that flags a reading" },
    { value: DEFAULT_DETECTION_CONFIG.maxCallAttempts, label: "unanswered calls before a supervisor steps in" },
  ];
  return (
    <section className="relative px-5 py-20 sm:px-8">
      <div className="mx-auto grid max-w-7xl gap-px overflow-hidden rounded-3xl border border-border/80 bg-border/60 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <Reveal key={stat.label} delay={i * 0.08} className="bg-background/80 p-8 backdrop-blur-xl">
            <p className="whitespace-nowrap font-heading text-[44px] font-semibold leading-none tracking-tight text-foreground lg:text-[42px] xl:text-[54px]">
              {stat.prefix && <span className="text-[0.55em] text-muted-foreground">{stat.prefix}</span>}
              <InViewNumber value={stat.value} decimals={stat.decimals || 0} suffix={stat.suffix || ""} className="ink-gradient" />
            </p>
            <p className="mt-3 max-w-[22ch] text-[14px] leading-snug text-muted-foreground">{stat.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------ features ----------------------------------------------- */

function Sparkline({ kind }) {
  const paths = {
    spike: "M0 30 L20 28 L40 31 L60 29 L80 30 L95 8 L110 30 L130 29 L150 30",
    flat: "M0 34 L30 26 L55 30 L70 18 L85 18 L100 18 L115 18 L130 18 L150 18",
    drift: "M0 34 L25 32 L50 29 L75 26 L100 22 L125 17 L150 12",
  };
  return (
    <svg viewBox="0 0 150 40" className="h-10 w-full" aria-hidden="true">
      <motion.path
        d={paths[kind]}
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: "easeInOut" }}
      />
    </svg>
  );
}

function Keypad() {
  const reduce = useReducedMotion();
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (reduce) return undefined;
    const id = setInterval(() => setLit((i) => (i + 1) % 4), 900);
    return () => clearInterval(id);
  }, [reduce]);
  const order = ["1", "2", "3", "0"];
  return (
    <div className="mx-auto grid w-36 grid-cols-3 gap-1.5">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((key) => (
        <span
          key={key}
          className={cn(
            "num flex h-8 items-center justify-center rounded-lg border text-[13px] transition-all duration-300",
            order[lit] === key
              ? "scale-110 border-primary bg-primary text-primary-foreground shadow-[0_0_18px_hsl(var(--primary)/0.8)]"
              : "border-border bg-background/60 text-muted-foreground",
          )}
        >
          {key}
        </span>
      ))}
    </div>
  );
}

function AuditTicker() {
  const entries = [
    "anomaly.detect · BHJ-07 pressure flagged",
    "call.start · Hindi · attempt 1",
    "call.reply · fault · 79%",
    "reading.quarantine · raw value preserved",
    "ticket.open · sensor fault",
    "incident.decide · officer confirmed weather",
    "settings.update · review cutoff 0.65",
    "ticket.resolve · repair note dictated",
  ];
  return (
    <div className="relative h-36 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_20%,#000_80%,transparent)]">
      <motion.ul
        animate={{ y: ["0%", "-50%"] }}
        transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
        className="space-y-2"
      >
        {[...entries, ...entries].map((entry, i) => (
          <li key={i} className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/50 px-3 py-1.5">
            <Lock className="h-3 w-3 shrink-0 text-normal" />
            <span className="num truncate text-[11.5px] text-muted-foreground">{entry}</span>
          </li>
        ))}
      </motion.ul>
    </div>
  );
}

function NeighbourMap() {
  const dots = [
    [30, 40],
    [62, 30],
    [70, 62],
    [38, 70],
    [20, 58],
    [80, 42],
  ];
  return (
    <div className="relative mx-auto aspect-square w-40">
      <div className="absolute inset-0 rounded-full border border-dashed border-primary/40" />
      <div className="absolute inset-0 rounded-full bg-primary/10 motion-safe:animate-[ring-pulse_3s_ease-out_infinite]" />
      {dots.map(([x, y]) => (
        <span key={`${x}-${y}`} className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-normal" style={{ left: `${x}%`, top: `${y}%` }} />
      ))}
      <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-alert shadow-[0_0_14px_hsl(var(--alert))]" />
    </div>
  );
}

export function Features() {
  const cards = [
    {
      span: "md:col-span-2",
      icon: Activity,
      title: "Three detectors before anyone is called",
      body: "A rolling 24-hour z-score, a stuck-sensor check and a slow-drift check, so a phone only rings when a reading is genuinely odd.",
      art: (
        <div className="grid grid-cols-3 gap-3">
          {[
            ["spike", "Sudden spike"],
            ["flat", "Flatline"],
            ["drift", "Slow drift"],
          ].map(([kind, label]) => (
            <div key={kind} className="well p-3">
              <Sparkline kind={kind} />
              <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: Smartphone,
      title: "Works on a 2G handset",
      body: "Answer by voice or press 1, 2, 3, or 0 to hear it again. No app, no data plan.",
      art: <Keypad />,
    },
    {
      icon: MapPinned,
      title: "Checked against its neighbours",
      body: "If stations within 600 km read normally, the odd one out gets a closer look.",
      art: <NeighbourMap />,
    },
    {
      span: "md:col-span-2",
      icon: ShieldCheck,
      title: "An audit trail nobody can edit",
      body: "Every detection, call, decision and repair is appended to a log the database refuses to change or delete.",
      art: <AuditTicker />,
    },
    {
      icon: Gavel,
      title: "People make the final call",
      body: "No public weather alert goes out without a district officer's confirmation.",
      art: (
        <div className="rounded-xl border border-alert/40 bg-alert/10 px-4 py-3 text-center">
          <p className="text-[12px] font-semibold text-alert">Confirm weather alert</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Requires an officer</p>
        </div>
      ),
    },
    {
      icon: CircleSlash,
      title: "Quarantined, never deleted",
      body: "A suspect reading is set aside from analytics but kept in full, so nothing is lost if the sensor was right.",
      art: (
        <div className="space-y-1.5">
          {[
            ["1006.1", false],
            ["991.4", true],
            ["1005.8", false],
          ].map(([value, suspect]) => (
            <div key={value} className={cn("flex items-center justify-between rounded-lg border px-3 py-1.5 text-[12px]", suspect ? "border-maintenance/40 bg-maintenance/10" : "border-border/70 bg-background/50")}>
              <span className="num text-foreground">{value} hPa</span>
              <span className={suspect ? "text-maintenance" : "text-muted-foreground"}>{suspect ? "Quarantined" : "In analytics"}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: PhoneMissed,
      title: "Silence never dismisses a reading",
      body: "Two unanswered calls queue an SMS and a supervisor callback. The anomaly stays open until a person decides.",
      art: (
        <div className="space-y-1.5 text-[12px]">
          {["Attempt 1 · no answer", "Attempt 2 · no answer"].map((label) => (
            <div key={label} className="flex items-center justify-between rounded-lg border border-border/70 bg-background/50 px-3 py-1.5">
              <span className="text-foreground">{label}</span>
              <PhoneMissed className="h-3.5 w-3.5 text-alert" />
            </div>
          ))}
          <div className="flex items-center justify-between rounded-lg border border-watch/40 bg-watch/10 px-3 py-1.5">
            <span className="font-medium text-watch">Supervisor callback queued</span>
            <span className="h-1.5 w-1.5 rounded-full bg-watch motion-safe:animate-ping" />
          </div>
        </div>
      ),
    },
  ];

  return (
    <section id="features" className="relative scroll-mt-24 px-5 py-28 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          kicker="Features"
          title="Built for the people who can't afford a false alarm"
          body="Every part of SkyGuard is there to separate a real storm from a broken sensor, and to leave a clear record of how the decision was made."
        />
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {cards.map((card, i) => {
            const Icon = card.icon;
            return (
              <Reveal key={card.title} delay={(i % 3) * 0.08} className={card.span}>
                <Tilt max={5} className="panel flex h-full flex-col gap-6 overflow-hidden p-6">
                  <div className="min-h-[120px]">{card.art}</div>
                  <div className="mt-auto">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/30">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-heading text-[19px] font-semibold tracking-tight text-foreground">{card.title}</h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{card.body}</p>
                  </div>
                </Tilt>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------- roles ------------------------------------------------- */

export function Roles() {
  const roles = [
    { key: "admin", icon: Radar, need: "A full picture of network health, confidence when changing detection policy, and an audit trail that's easy to review." },
    { key: "officer", icon: Users, need: "What needs a decision right now, the evidence side by side, and decisive controls with a clear record." },
    { key: "technician", icon: HardHat, need: "A clear repair queue, what's wrong and where, and a quick way to record the fix by voice or text." },
    { key: "caretaker", icon: UserRound, need: "Mostly a phone call in their own language, plus a simple read-only view of their station." },
  ];
  return (
    <section id="roles" className="relative scroll-mt-24 px-5 py-28 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-7xl">
        <SectionIntro kicker="Who it's for" title="One console, four points of view" body="The same data, shown to each person the way their job needs it." />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((role, i) => {
            const Icon = role.icon;
            return (
              <Reveal key={role.key} delay={i * 0.08}>
                <div className="panel group flex h-full flex-col overflow-hidden p-6 transition-transform duration-500 hover:-translate-y-1.5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/30 to-info/10 text-primary ring-1 ring-primary/30 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 font-heading text-[19px] font-semibold text-foreground">{ROLE_LABELS[role.key]}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{role.need}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
                    {navFor(role.key).map((item) => (
                      <span key={item.to} className="rounded-full border border-border bg-background/50 px-2 py-0.5 text-[11px] text-muted-foreground">
                        {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------- final CTA ----------------------------------------------- */

export function FinalCta() {
  return (
    <section className="relative overflow-hidden px-5 pb-28 pt-16 sm:px-8">
      <Lamp />
      <div className="relative -mt-24 text-center">
        <TextEffect
          as="h2"
          className="font-heading text-[44px] font-semibold leading-[1] tracking-[-0.045em] sm:text-[76px]"
          segmentClassName="ink-gradient pb-2"
        >
          Calm under pressure.
        </TextEffect>
        <Reveal delay={0.2}>
          <p className="mx-auto mt-5 max-w-[52ch] text-[17px] leading-relaxed text-muted-foreground">
            Open the console and run the whole loop yourself: inject a cyclone-like pressure drop, place the call, answer as the
            caretaker and watch the case route itself.
          </p>
        </Reveal>
        <Reveal delay={0.35} className="mt-9 flex flex-wrap justify-center gap-3">
          <Magnetic>
            <Button asChild className="h-12 rounded-full px-7 text-[15px]">
              <Link to="/overview">
                <PhoneCall className="h-4 w-4" />
                Open the console
              </Link>
            </Button>
          </Magnetic>
          <Button asChild variant="outline" className="h-12 rounded-full px-7 text-[15px]">
            <Link to="/calls">Try a voice check</Link>
          </Button>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border/70 px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-primary" />
          <span className="font-medium text-foreground">SkyGuard Voice</span> · voice-first weather triage
        </p>
        <p className="max-w-[60ch] sm:text-right">
          Demo: station telemetry and telephony are simulated in the browser. Workflows, data and decisions are real and stored in
          the database. Not a live IMD feed.
        </p>
      </div>
    </footer>
  );
}
