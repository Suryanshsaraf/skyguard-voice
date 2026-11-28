import { cn } from "@/lib/utils";

const TONES = {
  neutral: "border-border bg-secondary/70 text-muted-foreground",
  teal: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  red: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  violet: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  blue: "border-sky-500/30 bg-sky-500/10 text-sky-300",
};

export const STATUS_TONE = {
  normal: "teal",
  watch: "amber",
  alert: "red",
  maintenance: "violet",
  open: "amber",
  in_review: "blue",
  closed: "neutral",
  resolved: "teal",
  assigned: "blue",
  weather: "red",
  fault: "violet",
  review: "amber",
  high: "red",
  medium: "amber",
  low: "blue",
  answered: "teal",
  no_answer: "red",
  escalated: "amber",
  completed: "teal",
  pending: "neutral",
  ok: "teal",
  suspect: "amber",
  quarantined: "violet",
};

const LABELS = {
  in_review: "In review",
  no_answer: "No answer",
  weather: "Weather event",
  fault: "Sensor fault",
  review: "Needs review",
};

export function labelFor(status) {
  if (!status) return "—";
  if (LABELS[status]) return LABELS[status];
  return String(status).replace(/_/g, " ").replace(/^\w/, (char) => char.toUpperCase());
}

export default function StatusPill({ status, label, className }) {
  const tone = TONES[STATUS_TONE[status] || "neutral"];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em]",
        tone,
        className,
      )}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {label || labelFor(status)}
    </span>
  );
}