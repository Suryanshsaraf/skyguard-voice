import { useId } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Segmented filter whose highlight glides between options (shared layout animation).
// options: [{ key, label, count?, dot? }]
export default function Segmented({ options, value, onChange, className, ariaLabel }) {
  const layoutId = `seg-${useId()}`;
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("inline-flex flex-wrap items-center gap-1 rounded-full border border-border/80 bg-card/60 p-1 backdrop-blur-xl", className)}
    >
      {options.map((option) => {
        const active = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.key)}
            className={cn(
              "relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full bg-primary shadow-[0_0_20px_-4px_hsl(var(--primary)/0.7)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {option.dot && <span className={cn("h-1.5 w-1.5 rounded-full", option.dot)} />}
              {option.label}
              {option.count != null && (
                <span
                  className={cn(
                    "num rounded-full px-1.5 text-[10px]",
                    active ? "bg-primary-foreground/15 text-primary-foreground" : "bg-secondary text-muted-foreground",
                  )}
                >
                  {option.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
