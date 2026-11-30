import { createFileRoute, redirect } from "@tanstack/react-router";

// The landing page used to live here; it is now the front door at /. Keep old links working.
export const Route = createFileRoute("/landing")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
