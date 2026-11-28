import StatusPill from "@/components/StatusPill";
import { LANGUAGES } from "@/lib/skyguard";
import { clockOf } from "@/lib/format";

export default function CallLogList({ calls = [] }) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="eyebrow">Audit trail</p>
          <h2 className="mt-1 font-heading text-base font-medium text-foreground">Recent voice checks</h2>
        </div>
        <span className="num rounded-full border border-border bg-secondary/70 px-2 py-0.5 text-[11px] text-muted-foreground">
          {calls.length}
        </span>
      </div>
      <ul className="divide-y divide-border">
        {calls.length === 0 && (
          <li className="px-5 py-10 text-center text-xs text-muted-foreground">
            No calls yet. Place one to see the script, reply and decision logged here.
          </li>
        )}
        {calls.map((call) => (
          <li key={call.id} className="px-5 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-foreground">
                  {call.station_code} · {call.station_name}
                </p>
                <p className="num text-[10px] text-muted-foreground">
                  {clockOf(call.started_at)} · {LANGUAGES[call.language]?.label || call.language} · attempt {call.attempts || 1}
                </p>
              </div>
              <StatusPill status={call.status} />
            </div>
            {call.transcript_text && (
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">“{call.transcript_text}”</p>
            )}
            {call.turns?.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-[10px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground">
                  Call log · {call.turns.length} events
                </summary>
                <ul className="mt-1.5 space-y-1 border-l border-border pl-3">
                  {call.turns.map((turn, index) => (
                    <li key={index} className="text-[10px] leading-relaxed text-muted-foreground">
                      {turn}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}