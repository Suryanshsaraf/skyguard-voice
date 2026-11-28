import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AppShell from "@/components/AppShell";
import { roleOf } from "@/lib/roles";
import { ViewContext } from "@/lib/view";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const [previewRole, setPreviewRole] = useState(null);
  const realRole = roleOf(user);
  const role = previewRole || realRole;

  return (
    <AppShell user={user} role={role} canPreview={realRole === "admin"} onRoleChange={setPreviewRole}>
      <ViewContext.Provider value={{ user, role }}>
        <Outlet />
      </ViewContext.Provider>
    </AppShell>
  );
}