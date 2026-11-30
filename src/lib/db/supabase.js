/**
 * Supabase adapter: the same entity API as the in-memory store (list / filter / count / get / create /
 * update / updateMany / delete), backed by Postgres tables from supabase/migrations/0001_init.sql.
 * Server-only: it uses the service-role key, which must never reach the browser.
 */
import { createClient } from "@supabase/supabase-js";

// App entity name → Postgres table.
export const TABLES = {
  Station: "stations",
  Reading: "readings",
  Anomaly: "anomalies",
  Incident: "incidents",
  Ticket: "tickets",
  CallLog: "call_logs",
  Transcript: "transcripts",
  Settings: "settings",
  AuditLog: "audit_log",
};

const fail = (message, status = 500) => Object.assign(new Error(message), { status });

/** The app writes "" for "no linked record"; Postgres foreign keys need null instead. */
export function toRow(data) {
  const row = {};
  for (const [key, value] of Object.entries(data || {})) {
    row[key] = key.endsWith("_id") && value === "" ? null : value;
  }
  return row;
}

/** "-detected_at" → order by detected_at descending. */
export function parseSort(sort) {
  if (!sort) return null;
  const descending = sort.startsWith("-");
  return { column: descending ? sort.slice(1) : sort, ascending: !descending };
}

function check(result, entity) {
  if (result.error) throw fail(`${entity}: ${result.error.message}`);
  return result;
}

function makeEntityApi(client, entity) {
  const table = TABLES[entity];
  if (!table) throw fail(`Unknown entity ${entity}`);
  const from = () => client.from(table);

  const select = async (query, opts = {}) => {
    let request = from().select("*", { count: "exact" }).match(toRow(query));
    const sort = parseSort(opts.sort);
    if (sort) request = request.order(sort.column, { ascending: sort.ascending });
    if (opts.limit) request = request.limit(opts.limit);
    const { data, count } = check(await request, entity);
    return { items: data || [], total: count ?? (data || []).length };
  };

  return {
    list: (opts = {}) => select({}, opts),
    filter: (query = {}, opts = {}) => select(query, opts),

    async count(query = {}) {
      const { count } = check(await from().select("id", { count: "exact", head: true }).match(toRow(query)), entity);
      return count || 0;
    },

    async get(id) {
      const { data } = check(await from().select("*").eq("id", id).maybeSingle(), entity);
      if (!data) throw fail(`${entity} not found`, 404);
      return data;
    },

    async create(data) {
      const { data: row } = check(await from().insert(toRow(data)).select().single(), entity);
      return row;
    },

    async update(id, patch) {
      const { data } = check(await from().update(toRow(patch)).eq("id", id).select().maybeSingle(), entity);
      if (!data) throw fail(`${entity} not found`, 404);
      return data;
    },

    async updateMany(query = {}, updateDoc = {}) {
      const patch = toRow(updateDoc.$set || updateDoc);
      const { data } = check(await from().update(patch).match(toRow(query)).select("id"), entity);
      return { updated: (data || []).length };
    },

    async delete(id) {
      const { data } = check(await from().delete().eq("id", id).select("id"), entity);
      return { deleted: (data || []).length > 0 };
    },
  };
}

export function createSupabaseDb({ url, serviceRoleKey }) {
  const client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const cache = {};
  const entities = new Proxy(
    {},
    {
      get: (_, entity) => {
        if (typeof entity !== "string" || !(entity in TABLES)) return undefined;
        return (cache[entity] ??= makeEntityApi(client, entity));
      },
    },
  );
  return { entities };
}
