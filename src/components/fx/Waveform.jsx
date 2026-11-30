import { cn } from "@/lib/utils";

// Live voice waveform — animated bars while a call or microphone is active, flat when idle.
const HEIGHTS = [0.35, 0.6, 0.9, 0.55, 1, 0.7, 0.4, 0.85, 0.5, 0.95, 0.6, 0.3, 0.75, 0.45, 0.8, 0.55];

export default function Waveform({ active = true, bars = 16, className, tone = "bg-primary" }) {
  return (
    <div className={cn("flex h-8 items-center gap-[3px]", className)} aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn("w-[3px] origin-center rounded-full", tone, active ? "animate-wave" : "opacity-40")}
          style={{
            height: `${Math.round(HEIGHTS[i % HEIGHTS.length] * 100)}%`,
            animationDelay: `${(i % 8) * 0.09}s`,
            animationDuration: `${0.8 + (i % 5) * 0.12}s`,
            transform: active ? undefined : "scaleY(0.25)",
          }}
        />
      ))}
    </div>
  );
}
