import { cn } from "@/lib/utils";

// Animated weather illustration for empty and loading moments — a small Lottie-style loop
// drawn in SVG + CSS so it needs no animation runtime or downloaded files.
export function WeatherGlyph({ mode = "calm", className }) {
  return (
    <svg viewBox="0 0 120 90" className={cn("h-20 w-28", className)} aria-hidden="true">
      <defs>
        <linearGradient id="cloud-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--foreground) / 0.22)" />
          <stop offset="100%" stopColor="hsl(var(--foreground) / 0.08)" />
        </linearGradient>
      </defs>
      {mode === "calm" && (
        <g className="origin-center motion-safe:animate-[spin_24s_linear_infinite]" style={{ transformOrigin: "84px 26px" }}>
          <circle cx="84" cy="26" r="11" fill="hsl(var(--watch) / 0.85)" />
          {Array.from({ length: 8 }).map((_, i) => (
            <rect
              key={i}
              x="83"
              y="6"
              width="2"
              height="6"
              rx="1"
              fill="hsl(var(--watch) / 0.7)"
              transform={`rotate(${i * 45} 84 26)`}
            />
          ))}
        </g>
      )}
      <g className="motion-safe:animate-[float_6s_ease-in-out_infinite]">
        <path
          d="M30 62 a14 14 0 0 1 2-28 a20 20 0 0 1 38-4 a15 15 0 0 1 20 16 a12 12 0 0 1-4 16 Z"
          fill="url(#cloud-fill)"
          stroke="hsl(var(--foreground) / 0.25)"
          strokeWidth="1.2"
        />
      </g>
      {mode !== "calm" &&
        [38, 52, 66, 80].map((x, i) => (
          <line
            key={x}
            x1={x}
            y1="68"
            x2={x - 4}
            y2="80"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
            strokeLinecap="round"
            className="motion-safe:animate-[drizzle_1.1s_linear_infinite]"
            style={{ animationDelay: `${i * 0.22}s` }}
          />
        ))}
    </svg>
  );
}

export default function EmptyState({ title, body, mode = "calm", children, className }) {
  return (
    <div className={cn("panel flex flex-col items-center gap-2 px-6 py-12 text-center", className)}>
      <WeatherGlyph mode={mode} />
      {title && <p className="font-heading text-sm font-semibold text-foreground">{title}</p>}
      {body && <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p>}
      {children}
    </div>
  );
}
