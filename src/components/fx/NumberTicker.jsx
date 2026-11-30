import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

// Count-up number (Magic UI NumberTicker / ReactBits CountUp). Re-animates from the current
// value whenever the value changes, so live counts glide rather than jump.
export default function NumberTicker({ value, decimals = 0, suffix = "", className }) {
  const reduce = useReducedMotion();
  const target = Number(value) || 0;
  const motionValue = useMotionValue(reduce ? target : 0);
  const display = useTransform(motionValue, (latest) => `${latest.toFixed(decimals)}${suffix}`);

  useEffect(() => {
    if (reduce) {
      motionValue.set(target);
      return undefined;
    }
    const controls = animate(motionValue, target, { duration: 1.4, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [target, reduce, motionValue]);

  return <motion.span className={cn("num tabular-nums", className)}>{display}</motion.span>;
}
