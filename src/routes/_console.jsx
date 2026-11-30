import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { ROLES } from "@/lib/roles";
import { ViewContext } from "@/lib/view";

// The console layout. There is no login: the console opens directly, and the "View as" role is a
// display filter (which nav items and controls show), remembered in this browser only.
export const Route = createFileRoute("/_console")({
  ssr: false,
  component: ConsoleLayout,
});

const ROLE_KEY = "skyguard_view_role";
const THEME_KEY = "skyguard_theme";
const OPERATOR = { full_name: "Console operator", email: "" };

function ConsoleLayout() {
  const [role, setRole] = useState("admin");
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    try {
      const savedRole = window.localStorage.getItem(ROLE_KEY);
      if (ROLES.includes(savedRole)) setRole(savedRole);
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
      }
    } catch {
      // Storage unavailable (private mode): keep the defaults.
    }
  }, []);

  const changeRole = (next) => {
    setRole(next);
    try {
      window.localStorage.setItem(ROLE_KEY, next);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      document.documentElement.setAttribute("data-theme", next);
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  };

  return (
    <AppShell user={OPERATOR} role={role} onRoleChange={changeRole} theme={theme} onThemeToggle={toggleTheme}>
      <ViewContext.Provider value={{ user: OPERATOR, role }}>
        <Outlet />
      </ViewContext.Provider>
    </AppShell>
  );
}
