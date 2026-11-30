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
const OPERATOR = { full_name: "Console operator", email: "" };

function ConsoleLayout() {
  const [role, setRole] = useState("admin");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ROLE_KEY);
      if (ROLES.includes(saved)) setRole(saved);
    } catch {
      // Storage unavailable (private mode): keep the default role.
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

  return (
    <AppShell user={OPERATOR} role={role} onRoleChange={changeRole}>
      <ViewContext.Provider value={{ user: OPERATOR, role }}>
        <Outlet />
      </ViewContext.Provider>
    </AppShell>
  );
}
