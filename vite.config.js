import { fileURLToPath } from "node:url";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// Server-only settings read from .env during `npm run dev`. They go into process.env for server code
// (src/lib/db) and are never exposed to the browser bundle, unlike VITE_* variables.
const SERVER_ENV = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];

// TanStack Start on Node.js (deployed to Render).
// `npm run build` emits dist/client (static assets) and dist/server/server.js (a fetch handler),
// which server.mjs serves in production (`npm start`).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of SERVER_ENV) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  return {
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 5173 },
    plugins: [tanstackStart({ srcDirectory: "src" }), react()],
  };
});
