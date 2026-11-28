import { cn } from "@/lib/utils";

const TONE_TEXT = {
  teal: "text-emerald-300",
  amber: "text-amber-300",
  red: "text-rose-300",
  violet: "text-violet-300",
  blue: "text-sky-300",
  neutral: "text-foreground",
};

export default function KpiRow({ items }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="panel p-4">
          <p className="eyebrow truncate">{item.label}</p>
          <p className={cn("num mt-3 text-2xl font-medium leading-none", TONE_TEXT[item.tone || "neutral"])}>
            {item.value}
            {item.unit && <span className="ml-1 text-xs font-normal text-muted-foreground">{item.unit}</span>}
          </p>
          {item.hint && <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{item.hint}</p>}
        </div>
      ))}
    </div>
  );
}