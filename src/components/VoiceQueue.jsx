import { Link } from "@tanstack/react-router";
import { PhoneCall } from "lucide-react";
import StatusPill from "@/components/StatusPill";

const PARAM_LABEL = { pressure: "Pressure", temperature: "Temperature", humidity: "Humidity" };

export default function VoiceQueue({ items = [] }) {
  return (
    <section className="panel flex flex-col">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="eyebrow">Awaiting ground truth</p>
          <h2 className="mt-1 font-heading text-base font-medium text-foreground">Voice check queue</h2>
        </div>
        <span className="num rounded-full border border-border bg-secondary/70 px-2 py-0.5 text-[11px] text-muted-foreground">
          {items.length}
        </span>
      </div>
      <ul className="divide-y divide-border">
        {items.length === 0 && (
          <li className="px-5 py-8 text-center text-xs text-muted-foreground">No open anomalies. Every station is nominal.</li>
        )}
        {items.map((item) => (
          <li key={item.id} className="row-hover flex items-center gap-3 px-5 py-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background/60">
              <PhoneCall className="h-3.5 w-3.5 text-primary" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">
                {item.station_code} · {PARAM_LABEL[item.parameter] || item.parameter}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {item.station_name} · {item.detected_at}
              </p>
            </div>
            <StatusPill status={item.severity} />
          </li>
        ))}
      </ul>
      <div className="mt-auto border-t border-border px-5 py-3">
        <Link to="/calls" className="text-[11px] font-medium text-primary hover:underline">
          Open voice console →
        </Link>
      </div>
    </section>
  );
}