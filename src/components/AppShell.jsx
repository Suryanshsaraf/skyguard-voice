import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, Radio, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import { initialsOf, navFor, ROLE_LABELS, ROLE_SHORT, ROLES } from "@/lib/roles";

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
        <Waves className="h-4.5 w-4.5 text-primary" />
      </span>
      <span className="leading-tight">
        <span className="block font-heading text-[13px] font-semibold tracking-[0.18em] text-foreground">SKYGUARD</span>
        <span className="block text-[9px] uppercase tracking-[0.3em] text-muted-foreground">Voice network</span>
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
          "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
          active
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-border bg-card/60 text-muted-foreground",
        )}
      >
        <Icon className="h-3.5 w-3.5" />
        {label}
      </Link>
    );
  }
  return (
    <Link
      to={to}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
        active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
      )}
    >
      {active && <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-primary" />}
      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
      <span className="font-medium">{label}</span>
    </Link>
  );
}

export default function AppShell({ user, role, canPreview, onRoleChange, children }) {
  const items = navFor(role);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { logout } = useAuth();
  const [clock, setClock] = useState("--:--");

  useEffect(() => {
    const tick = () =>
      setClock(
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Kolkata",
          hour12: false,
        }).format(new Date()),
      );
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  const isActive = (to) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`));

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-card/40 backdrop-blur-sm lg:flex">
        <div className="px-5 py-6">
          <Brand />
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => (
            <NavLink key={item.to} {...item} active={isActive(item.to)} />
          ))}
        </nav>
        <div className="space-y-3 border-t border-border p-4">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2">
            <Radio className="h-3.5 w-3.5 text-accent" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-foreground">Voice link · simulation</p>
              <p className="truncate text-[10px] text-muted-foreground">No telephony provider connected</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-secondary text-[11px] font-semibold text-foreground">
              {initialsOf(user?.full_name, user?.email)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">{user?.full_name || "Signed in"}</p>
              <p className="truncate text-[10px] text-muted-foreground">{ROLE_LABELS[role]}</p>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => logout()} aria-label="Sign out">
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Brand />
            </div>
            <div className="hidden items-center gap-4 lg:flex">
              <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                Telemetry ingest active
              </span>
              <span className="h-3 w-px bg-border" />
              <span className="num text-[11px] text-muted-foreground">{clock} IST</span>
            </div>
            <div className="flex items-center gap-2">
              {canPreview && (
                <Select value={role} onValueChange={onRoleChange}>
                  <SelectTrigger className="h-8 w-[152px] rounded-full border-border bg-card/60 text-[11px]">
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
              )}
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-secondary text-[11px] font-semibold lg:hidden">
                {initialsOf(user?.full_name, user?.email)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground lg:hidden"
                onClick={() => logout()}
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto px-3 pb-2.5 lg:hidden">
            {items.map((item) => (
              <NavLink key={item.to} {...item} active={isActive(item.to)} mobile />
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-20 pt-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}