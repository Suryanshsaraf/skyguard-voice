import { cn } from "@/lib/utils";

// Severity shown as a 1–3 bar meter so it reads even in greyscale; colour reinforces, never alone.
const LEVELS = { low: 1, medium: 2, high: 3 };
const TONE = { low: "bg-info", medium: "bg-watch", high: "bg-alert" };

export default function SeverityMeter({ severity = "low", showLabel = true, className }) {
  const level = LEVELS[severity] || 1;
  const tone = TONE[severity] || "bg-info";

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="flex items-end gap-[2px]" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn(
              "w-[3px] rounded-[1px]",
              bar === 1 ? "h-2" : bar === 2 ? "h-2.5" : "h-3",
              bar <= level ? tone : "bg-border-strong",
            )}
          />
        ))}
      </span>
      {showLabel && <span className="text-[11px] font-medium capitalize text-muted-foreground">{severity}</span>}
    </span>
  );
}
