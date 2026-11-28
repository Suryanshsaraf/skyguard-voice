import { cn } from "@/lib/utils";

export default function ConfidenceBar({ value, label = "Confidence", className }) {
  const percent = Math.round((Number(value) || 0) * 100);
  const tone = percent >= 75 ? "bg-emerald-400" : percent >= 50 ? "bg-amber-400" : "bg-rose-400";

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        <span>{label}</span>
        <span className="num text-foreground">{percent}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full transition-all duration-500", tone)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}