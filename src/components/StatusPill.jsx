import { cn } from "@/lib/utils";

// Each tone pairs a colour with a distinct SHAPE, so status is never carried by colour alone.
const TONES = {
  neutral: { cls: "border-border bg-secondary/70 text-muted-foreground", shape: "dash" },
  normal: { cls: "border-normal/30 bg-normal/10 text-normal", shape: "circle" },
  watch: { cls: "border-watch/35 bg-watch/12 text-watch", shape: "diamond" },
  alert: { cls: "border-alert/40 bg-alert/12 text-alert", shape: "triangle" },
  maintenance: { cls: "border-maintenance/35 bg-maintenance/12 text-maintenance", shape: "square" },
  info: { cls: "border-info/35 bg-info/12 text-info", shape: "ring" },
};

// Keeps the old key names (teal/amber/red/violet/blue) working, mapped to the new semantic tones.
export const STATUS_TONE = {
  normal: "normal",
  watch: "watch",
  alert: "alert",
  maintenance: "maintenance",
  open: "watch",
  in_review: "info",
  closed: "neutral",
  resolved: "normal",
  assigned: "info",
  weather: "alert",
  fault: "maintenance",
  review: "watch",
  high: "alert",
  medium: "watch",
  low: "info",
  answered: "normal",
  no_answer: "alert",
  escalated: "watch",
  completed: "normal",
  initiated: "info",
  pending: "neutral",
  ok: "normal",
  suspect: "watch",
  quarantined: "maintenance",
  // Legacy colour keys, still honoured if passed directly.
  teal: "normal",
  amber: "watch",
  red: "alert",
  violet: "maintenance",
  blue: "info",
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
  return String(status)
    .replace(/_/g, " ")
    .replace(/^\w/, (char) => char.toUpperCase());
}

export function toneFor(status) {
  return STATUS_TONE[status] || "neutral";
}

function Glyph({ shape }) {
  return (
    <svg viewBox="0 0 8 8" className="h-2 w-2 shrink-0" aria-hidden="true">
      {shape === "circle" && <circle cx="4" cy="4" r="3" fill="currentColor" />}
      {shape === "diamond" && <path d="M4 0.8 L7.2 4 L4 7.2 L0.8 4 Z" fill="currentColor" />}
      {shape === "triangle" && <path d="M4 0.8 L7.3 7 L0.7 7 Z" fill="currentColor" />}
      {shape === "square" && <rect x="1.1" y="1.1" width="5.8" height="5.8" rx="1" fill="currentColor" />}
      {shape === "ring" && <circle cx="4" cy="4" r="2.7" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {shape === "dash" && <rect x="1" y="3.2" width="6" height="1.6" rx="0.8" fill="currentColor" />}
    </svg>
  );
}

export default function StatusPill({ status, label, className }) {
  const tone = TONES[STATUS_TONE[status] || "neutral"] || TONES.neutral;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
        tone.cls,
        className,
      )}
    >
      <Glyph shape={tone.shape} />
      {label || labelFor(status)}
    </span>
  );
}
