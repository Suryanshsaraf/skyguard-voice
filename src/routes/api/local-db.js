import { createFileRoute } from "@tanstack/react-router";
import { getLocalDb } from "@/lib/localDb";

export const Route = createFileRoute("/api/local-db")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { entity, method, args = [] } = await request.json();
          const db = getLocalDb(request);
          const target = db.entities[entity];
          if (!target || typeof target[method] !== "function") {
            return Response.json({ error: `Unknown entity method ${entity}.${method}` }, { status: 400 });
          }
          const result = await target[method](...args);
          return Response.json({ ok: true, result });
        } catch (err) {
          return Response.json(
            { ok: false, error: err?.message || "Local DB error" },
            { status: err?.status || 500 },
          );
        }
      },
    },
  },
});
