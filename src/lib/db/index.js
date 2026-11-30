/**
 * Server-side database handle. Every server function gets its data through `getDb()`.
 * It returns `{ entities }`, where `entities.<Name>` exposes list / filter / count / get / create /
 * update / updateMany / delete.
 *
 * - SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set → Supabase (Postgres). Used on Render.
 * - Neither set → the in-memory demo store (src/lib/localDb.js), reset on every restart.
 *
 * Never import this from browser code: pages read and write through server functions only.
 */
import { getLocalDb } from "@/lib/localDb";
import { createSupabaseDb } from "@/lib/db/supabase";

let supabaseDb = null;

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceRoleKey) return { url, serviceRoleKey };
  if (url || serviceRoleKey) {
    throw new Error("Set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or neither (in-memory demo).");
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_MEMORY_DB !== "1") {
    // A production server without a database would silently lose every change on restart.
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production.");
  }
  return null;
}

/** Which backend is active: "supabase" or "memory". */
export function getDbKind() {
  return supabaseConfig() ? "supabase" : "memory";
}

export function getDb() {
  const config = supabaseConfig();
  if (!config) return getLocalDb();
  supabaseDb ??= createSupabaseDb(config);
  return supabaseDb;
}
