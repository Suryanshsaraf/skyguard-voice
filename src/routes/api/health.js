import { createFileRoute } from "@tanstack/react-router";
import { getDb, getDbKind } from "@/lib/db";

// GET /api/health: Render's health check, and the URL to ping on a schedule so the free Supabase
// project never sits idle long enough to pause. It runs one tiny read and reports only ok/failed,
// never error details or configuration values.
const noStore = { "Cache-Control": "no-store" };

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        let db = "unconfigured";
        try {
          db = getDbKind();
          await getDb().entities.Station.list({ limit: 1 });
          return Response.json({ ok: true, db }, { headers: noStore });
        } catch {
          return Response.json({ ok: false, db }, { status: 503, headers: noStore });
        }
      },
    },
  },
});
