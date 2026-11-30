import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { MotionConfig, motion } from "framer-motion";
import { Moon, Radar, Radio, Sparkles, Sun } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import Aurora from "@/components/fx/Aurora";
import BorderBeam from "@/components/fx/BorderBeam";
import Waveform from "@/components/fx/Waveform";
import { cn } from "@/lib/utils";
import { initialsOf, navFor, ROLE_LABELS, ROLES } from "@/lib/roles";

/* --------------------------------------------- top bar pieces --------------------------------------------- */

function Brand() {
  return (
    <Link to="/overview" className="flex shrink-0 items-center gap-2.5" aria-label="SkyGuard Voice, network overview">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 via-primary/10 to-transparent ring-1 ring-primary/40">
        <BorderBeam duration={6} width={1} />
        <Radar className="relative h-4.5 w-4.5 text-primary drop-shadow-[0_0_8px_hsl(var(--primary)/0.8)]" />
      </span>
      <span className="leading-tight">
        <span className="ink-gradient block font-heading text-[15px] font-semibold tracking-tight">SkyGuard</span>
        <span className="hidden text-[10.5px] font-medium tracking-wide text-muted-foreground sm:block">Voice operations</span>
      </span>
    </Link>
  );
}

function TelemetryPill() {
  return (
    <span
      className="hidden items-center gap-2 rounded-full border border-normal/25 bg-normal/10 px-2.5 py-1 text-[11px] font-medium text-normal sm:flex"
      title="Telemetry ingest active"
    >
      <span className="live-dot">
        <span className="absolute inline-flex h-full w-full rounded-full bg-normal opacity-60 motion-safe:animate-ping" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-normal" />
      </span>
      <span className="hidden md:inline">Telemetry ingest active</span>
    </span>
  );
}

const pillButton =
  "flex h-9 shrink-0 items-center gap-2 rounded-full border border-border bg-card/70 px-2.5 text-[12px] font-medium text-muted-foreground backdrop-blur-xl transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function VoiceLinkPopover() {
  return (
    <Popover>
      <PopoverTrigger className={pillButton} aria-label="Voice link status: simulation">
        <Radio className="h-3.5 w-3.5 text-primary" />
        <Waveform active bars={6} className="hidden h-3.5 gap-[2px] sm:flex" tone="bg-primary/70" />
        <span className="hidden lg:inline">Voice link</span>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-72 rounded-xl border-border/80 bg-popover/95 p-4 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
            <Radio className="h-4 w-4 text-primary" /> Voice link · simulation
          </p>
          <span className="rounded-full border border-watch/30 bg-watch/10 px-2 py-0.5 text-[10px] font-medium text-watch">Simulated</span>
        </div>
        <Waveform active bars={30} className="mt-3 h-8 justify-between" tone="bg-primary/70" />
        <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
          No telephony provider connected. Calls, spoken prompts and caretaker replies run in the browser, so every step stays
          visible and nothing leaves the app.
        </p>
      </PopoverContent>
    </Popover>
  );
}

function ProductTourButton() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link to="/" className={pillButton} aria-label="Product tour">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="hidden lg:inline">Product tour</span>
        </Link>
      </TooltipTrigger>
      <TooltipContent className="lg:hidden">Product tour</TooltipContent>
    </Tooltip>
  );
}

function ThemeToggle({ theme, onToggle }) {
  const isDark = theme !== "light";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(pillButton, "w-9 justify-center overflow-hidden px-0")}
    >
      <motion.span
        key={isDark ? "sun" : "moon"}
        initial={{ y: 14, rotate: -90, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 24 }}
      >
        {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </motion.span>
    </button>
  );
}

// The operator identity and the "View as" role live in one control, so the role is never shown twice.
function OperatorRoleSelect({ user, role, onRoleChange }) {
  return (
    <Select value={role} onValueChange={onRoleChange}>
      <SelectTrigger
        aria-label={`View as role, currently ${ROLE_LABELS[role]}`}
        className="h-9 w-auto shrink-0 gap-2 rounded-full border-border bg-card/70 py-0 pl-1 pr-2.5 backdrop-blur-xl"
      >
        <SelectValue>
          <span className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/40 to-info/40 text-[10.5px] font-semibold text-foreground ring-1 ring-border">
              {initialsOf(user?.full_name, user?.email)}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-[10px] text-muted-foreground">{user?.full_name || "Console operator"}</span>
              <span className="block text-[12px] font-medium text-foreground">{ROLE_LABELS[role]}</span>
            </span>
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        <SelectGroup>
          <SelectLabel className="text-[11px] font-medium text-muted-foreground">View the console as</SelectLabel>
          {ROLES.map((option) => (
            <SelectItem key={option} value={option} className="text-xs">
              {ROLE_LABELS[option]}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/* ----------------------------------------------- bottom dock ----------------------------------------------- */

// Floating frosted-glass dock. data-theme="dark" pins it to the dark tokens in both themes, so its
// labels always sit on a dark, blurred fill and never clash with the content scrolling underneath.
function NavDock({ items, isActive }) {
  return (
    <nav
      data-theme="dark"
      aria-label="Console"
      className="fixed bottom-4 left-1/2 z-40 max-w-[calc(100vw-1.5rem)] -translate-x-1/2"
    >
      <ul className="flex items-center gap-0.5 whitespace-nowrap rounded-full border border-white/10 bg-background/75 p-1.5 shadow-[0_18px_50px_-12px_rgb(0_0_0/0.75),inset_0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-md">
        {items.map(({ to, label, icon: Icon }) => {
          const active = isActive(to);
          return (
            <li key={to}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    to={to}
                    aria-label={label}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 w-10 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:w-auto md:px-2.5 lg:gap-2 lg:px-3.5 lg:text-[13px]",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="dock-active"
                        className="absolute inset-0 rounded-full bg-primary/15 ring-1 ring-primary/45 shadow-[0_0_18px_-4px_hsl(var(--primary)/0.8)]"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <Icon className={cn("relative h-4 w-4 shrink-0", active && "text-primary")} />
                    <span className="relative hidden md:inline">{label}</span>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={10} className="md:hidden">
                  {label}
                </TooltipContent>
              </Tooltip>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* --------------------------------------------------- shell --------------------------------------------------- */

export default function AppShell({ user, role, onRoleChange, theme, onThemeToggle, children }) {
  const items = navFor(role);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [clock, setClock] = useState("--:--:--");

  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Asia/Kolkata",
      hour12: false,
    });
    const tick = () => setClock(format.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // One listener drives the cursor spotlight on every `.panel` (see index.css).
  useEffect(() => {
    const onMove = (event) => {
      const panel = event.target?.closest?.(".panel");
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      panel.style.setProperty("--my", `${event.clientY - rect.top}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const isActive = (to) => pathname === to || pathname.startsWith(`${to}/`);

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={200}>
        <Aurora />
        <div className="flex min-h-screen min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-background/55 backdrop-blur-2xl">
            <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-10">
              <div className="flex min-w-0 items-center gap-3">
                <Brand />
                <TelemetryPill />
              </div>
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <span className="num hidden h-9 items-center rounded-full border border-border bg-card/70 px-3 text-[11px] text-foreground backdrop-blur-xl md:inline-flex">
                  {clock} <span className="ml-1 text-muted-foreground">IST</span>
                </span>
                <VoiceLinkPopover />
                <ProductTourButton />
                <ThemeToggle theme={theme} onToggle={onThemeToggle} />
                <OperatorRoleSelect user={user} role={role} onRoleChange={onRoleChange} />
              </div>
            </div>
          </header>

          {/* pb-28 keeps the last cards clear of the floating dock (52px tall, 16px off the bottom). */}
          <main className="mx-auto w-full min-w-0 max-w-[1680px] flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-10">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </main>
        </div>

        <NavDock items={items} isActive={isActive} />
      </TooltipProvider>
    </MotionConfig>
  );
}
