import { motion, useReducedMotion } from "framer-motion";
import NumberTicker from "@/components/fx/NumberTicker";
import { cn } from "@/lib/utils";

// Circular confidence gauge whose arc draws in. Tone follows the same bands as ConfidenceBar,
// and the band name is printed so the value never relies on colour alone.
export default function RadialGauge({ value, size = 92, stroke = 7, label = "Confidence", className }) {
  const reduce = useReducedMotion();
  const percent = Math.max(0, Math.min(100, Math.round((Number(value) || 0) * 100)));
  const tone = percent >= 75 ? "hsl(var(--normal))" : percent >= 50 ? "hsl(var(--watch))" : "hsl(var(--alert))";
  const band = percent >= 75 ? "High" : percent >= 50 ? "Moderate" : "Low";
  const radius = (size - stroke) / 2;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(var(--secondary))" strokeWidth={stroke} />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tone}
            strokeWidth={stroke}
            strokeLinecap="round"
            initial={{ pathLength: reduce ? percent / 100 : 0 }}
            animate={{ pathLength: percent / 100 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            style={{ filter: `drop-shadow(0 0 6px ${tone})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[20px] font-semibold leading-none text-foreground">
            <NumberTicker value={percent} suffix="%" />
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="eyebrow">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-foreground">{band}</p>
      </div>
    </div>
  );
}
