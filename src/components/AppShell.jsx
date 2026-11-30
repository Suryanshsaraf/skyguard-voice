import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { MotionConfig, motion } from "framer-motion";
import { Moon, Radar, Radio, Sparkles, Sun } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Aurora from "@/components/fx/Aurora";
import BorderBeam from "@/components/fx/BorderBeam";
import Waveform from "@/components/fx/Waveform";
import { cn } from "@/lib/utils";
import { initialsOf, navFor, ROLE_LABELS, ROLE_SHORT, ROLES } from "@/lib/roles";

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 via-primary/10 to-transparent ring-1 ring-primary/40">
        <BorderBeam duration={6} width={1} />
        <span className="absolute inset-1 rounded-lg bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.35),transparent_60%)]" />
        <Radar className="relative h-5 w-5 text-primary drop-shadow-[0_0_8px_hsl(var(--primary)/0.8)]" />
      </span>
      <span className="leading-tight">
        <span className="ink-gradient block font-heading text-[16px] font-semibold tracking-tight">SkyGuard</span>
        <span className="block text-[10.5px] font-medium tracking-wide text-muted-foreground">Voice operations</span>
      </span>
    </div>
  );
}

function NavLink({ to, label, icon: Icon, active, mobile }) {
  if (mobile) {
    return (
      <Link
        to={to}
        className={cn(
          "relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
          active ? "text-primary" : "text-muted-foreground hover:text-foreground",
        )}
      >
        {active && (
          <motion.span
            layoutId="nav-active-mobile"
            className="absolute inset-0 rounded-full border border-primary/40 bg-primary/10"
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          />
        )}
        <Icon className="relative h-3.5 w-3.5" />
        <span className="relative">{label}</span>
      </Link>
    );
  }
  return (
    <Link
      to={to}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
        active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {active && (
        <motion.span
          layoutId="nav-active"
          className="absolute inset-0 rounded-lg border border-primary/25 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent"
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        >
          <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-primary shadow-[0_0_12px_hsl(var(--primary))]" />
        </motion.span>
      )}
      <Icon
        className={cn(
          "relative h-4 w-4 shrink-0 transition-transform duration-300 group-hover:scale-110",
          active ? "text-primary drop-shadow-[0_0_6px_hsl(var(--primary)/0.7)]" : "text-muted-foreground group-hover:text-foreground",
        )}
      />
      <span className="relative font-medium">{label}</span>
    </Link>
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
      className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-border bg-card/70 text-muted-foreground backdrop-blur-xl transition-colors hover:text-foreground"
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
      <Aurora />
      <div className="min-h-screen lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-screen flex-col border-r border-border/70 bg-sidebar/55 backdrop-blur-2xl lg:flex">
          <div className="px-5 py-6">
            <Brand />
          </div>
          <p className="px-6 pb-2 text-[10.5px] font-medium text-muted-foreground/80">Console</p>
          <nav className="flex-1 space-y-1 px-3">
            {items.map((item) => (
              <NavLink key={item.to} {...item} active={isActive(item.to)} />
            ))}
          </nav>
          <div className="space-y-3 p-4">
            <Link
              to="/"
              className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary transition-transform group-hover:rotate-12" />
              Product tour
            </Link>
            <div className="panel overflow-hidden p-3">
              <div className="flex items-center gap-2">
                <Radio className="h-3.5 w-3.5 shrink-0 text-primary" />
                <p className="text-[11px] font-medium text-foreground">Voice link · simulation</p>
              </div>
              <Waveform active bars={22} className="mt-2 h-6" tone="bg-primary/60" />
              <p className="mt-1.5 truncate text-[10px] text-muted-foreground">No telephony provider connected</p>
            </div>
            <div className="flex items-center gap-2.5 px-1">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary/40 to-info/40 text-[11px] font-semibold text-foreground ring-1 ring-border">
                {initialsOf(user?.full_name, user?.email)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{user?.full_name || "Console operator"}</p>
                <p className="truncate text-[10px] text-muted-foreground">Viewing as {ROLE_LABELS[role]}</p>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-background/55 backdrop-blur-2xl">
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <div className="lg:hidden">
                <Brand />
              </div>
              <div className="hidden items-center gap-4 lg:flex">
                <span className="flex items-center gap-2 rounded-full border border-normal/25 bg-normal/10 px-2.5 py-1 text-[11px] font-medium text-normal">
                  <span className="live-dot">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-normal opacity-60 motion-safe:animate-ping" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-normal" />
                  </span>
                  Telemetry ingest active
                </span>
                <span className="text-shimmer text-[11px] font-medium">Detect · Call · Understand · Route · Decide</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="num hidden rounded-full border border-border bg-card/70 px-3 py-1 text-[11px] text-foreground backdrop-blur-xl sm:inline-flex">
                  {clock} <span className="ml-1 text-muted-foreground">IST</span>
                </span>
                <ThemeToggle theme={theme} onToggle={onThemeToggle} />
                <Select value={role} onValueChange={onRoleChange}>
                  <SelectTrigger className="h-8 w-[152px] rounded-full border-border bg-card/70 text-[11px] backdrop-blur-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((option) => (
                      <SelectItem key={option} value={option} className="text-xs">
                        View as · {ROLE_SHORT[option]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-1 overflow-x-auto px-3 pb-2.5 lg:hidden">
              {items.map((item) => (
                <NavLink key={item.to} {...item} active={isActive(item.to)} mobile />
              ))}
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-20 pt-6 sm:px-6 lg:px-8">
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
      </div>
    </MotionConfig>
  );
}
