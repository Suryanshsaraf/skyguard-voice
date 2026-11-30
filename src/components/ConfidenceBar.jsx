import { cn } from "@/lib/utils";

// Confidence as a calibrated gauge: a tick scale underneath makes the value legible, not just a fill.
export default function ConfidenceBar({ value, label = "Confidence", className }) {
  const percent = Math.max(0, Math.min(100, Math.round((Number(value) || 0) * 100)));
  const tone = percent >= 75 ? "bg-normal" : percent >= 50 ? "bg-watch" : "bg-alert";
  const band = percent >= 75 ? "High" : percent >= 50 ? "Moderate" : "Low";

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{label}</span>
        <span>
          <span className="num font-medium text-foreground">{percent}%</span>{" "}
          <span className="text-muted-foreground">· {band}</span>
        </span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full transition-all duration-500", tone)} style={{ width: `${percent}%` }} />
        {/* Quartile ticks for reading the gauge at a glance. */}
        <div className="pointer-events-none absolute inset-0 flex justify-between px-[25%]">
          <span className="h-full w-px bg-background/50" />
          <span className="h-full w-px bg-background/50" />
          <span className="h-full w-px bg-background/50" />
        </div>
      </div>
    </div>
  );
}
