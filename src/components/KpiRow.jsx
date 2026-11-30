import BorderBeam from "@/components/fx/BorderBeam";
import NumberTicker from "@/components/fx/NumberTicker";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import { cn } from "@/lib/utils";

// Map legacy + semantic tone keys to the status tokens.
const TONE = {
  neutral: { text: "text-foreground", icon: "text-primary bg-primary/10 ring-primary/25", glow: "hsl(var(--primary))" },
  normal: { text: "text-normal", icon: "text-normal bg-normal/10 ring-normal/30", glow: "hsl(var(--normal))" },
  watch: { text: "text-watch", icon: "text-watch bg-watch/10 ring-watch/30", glow: "hsl(var(--watch))" },
  alert: { text: "text-alert", icon: "text-alert bg-alert/10 ring-alert/30", glow: "hsl(var(--alert))" },
  maintenance: { text: "text-maintenance", icon: "text-maintenance bg-maintenance/10 ring-maintenance/30", glow: "hsl(var(--maintenance))" },
  info: { text: "text-info", icon: "text-info bg-info/10 ring-info/30", glow: "hsl(var(--info))" },
};
const ALIAS = { amber: "watch", red: "alert", violet: "maintenance", teal: "normal", blue: "info" };

export default function KpiRow({ items }) {
  return (
    <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4" stagger={0.08}>
      {items.map((item) => {
        const key = ALIAS[item.tone] || item.tone || "neutral";
        const tone = TONE[key] || TONE.neutral;
        const numeric = Number(item.value);
        const hot = key !== "neutral" && numeric > 0;
        const Icon = item.icon;
        return (
          <StaggerItem key={item.label} className="panel overflow-hidden p-4">
            {hot && key === "alert" && <BorderBeam color={tone.glow} duration={4} />}
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-25 blur-2xl"
              style={{ background: hot ? tone.glow : "hsl(var(--primary) / 0.5)" }}
            />
            <div className="relative flex items-start justify-between gap-2">
              <p className="eyebrow">{item.label}</p>
              {Icon && (
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg ring-1", hot ? tone.icon : TONE.neutral.icon)}>
                  <Icon className="h-4 w-4" />
                </span>
              )}
            </div>
            <p className={cn("relative mt-2 text-[34px] font-semibold leading-none tracking-tight", hot ? tone.text : "text-foreground")}>
              {Number.isFinite(numeric) ? <NumberTicker value={numeric} /> : item.value}
              {item.unit && <span className="ml-1 text-xs font-normal text-muted-foreground">{item.unit}</span>}
            </p>
            {item.hint && <p className="relative mt-2 text-[11.5px] leading-snug text-muted-foreground">{item.hint}</p>}
          </StaggerItem>
        );
      })}
    </Stagger>
  );
}
