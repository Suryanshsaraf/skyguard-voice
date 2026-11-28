import StatusPill from "@/components/StatusPill";
import { cn } from "@/lib/utils";

const PARAM = {
  pressure: { label: "Pressure", unit: "hPa" },
  temperature: { label: "Temperature", unit: "°C" },
  humidity: { label: "Humidity", unit: "%" },
};

export default function AnomalyFeed({ items = [] }) {
  return (
    <section className="panel">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="eyebrow">Detector output</p>
          <h2 className="mt-1 font-heading text-base font-medium text-foreground">Recent anomalies</h2>
        </div>
      </div>
      <ul className="divide-y divide-border">
        {items.length === 0 && <li className="px-5 py-8 text-center text-xs text-muted-foreground">Nothing flagged in the last 24 hours.</li>}
        {items.map((item) => {
          const meta = PARAM[item.parameter] || { label: item.parameter, unit: "" };
          const delta = Number(item.value) - Number(item.baseline);
          return (
            <li key={item.id} className="row-hover px-5 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[12px] font-medium text-foreground">
                  {item.station_code} <span className="font-normal text-muted-foreground">{meta.label}</span>
                </p>
                <StatusPill status={item.severity} />
              </div>
              <div className="mt-1.5 flex items-baseline gap-2 text-[11px] text-muted-foreground">
                <span className="num text-sm text-foreground">
                  {Number(item.value).toFixed(1)}
                  <span className="ml-0.5 text-[10px] text-muted-foreground">{meta.unit}</span>
                </span>
                <span className={cn("num", delta > 0 ? "text-rose-300" : "text-sky-300")}>
                  {delta > 0 ? "+" : ""}
                  {delta.toFixed(1)}
                </span>
                <span>vs {Number(item.baseline).toFixed(1)}</span>
                <span className="ml-auto num">z {Number(item.z_score).toFixed(1)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}