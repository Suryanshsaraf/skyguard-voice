// Production entry for Render (and any Node host): `npm run build`, then `npm start`.
// Serves the built browser assets from dist/client and passes every other request to the
// TanStack Start handler in dist/server/server.js. Listens on $PORT (Render sets it).
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "srvx";
import app from "./dist/server/server.js";

const CLIENT_DIR = resolve(fileURLToPath(new URL("./dist/client", import.meta.url)));

const TYPES = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json",
};

async function serveStatic(request) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url).pathname);
  } catch {
    return null;
  }
  if (pathname === "/" || pathname.endsWith("/")) return null;

  // Resolve inside dist/client only; anything that escapes it (../) is not a static file.
  const file = resolve(CLIENT_DIR, `.${pathname}`);
  if (!file.startsWith(CLIENT_DIR + sep)) return null;

  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return null;

  const headers = {
    "Content-Type": TYPES[extname(file).toLowerCase()] || "application/octet-stream",
    "Content-Length": String(info.size),
    // Files under /assets/ have content hashes in their names, so they can be cached forever.
    "Cache-Control": pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=3600",
  };
  return new Response(request.method === "HEAD" ? null : await readFile(file), { headers });
}

const port = Number(process.env.PORT) || 3000;

serve({
  port,
  hostname: "0.0.0.0",
  fetch: async (request) => (await serveStatic(request)) || app.fetch(request),
});

console.log(`SkyGuard Voice listening on port ${port}`);
