import { useMemo } from "react";

// Monsoon rain streaks (Aceternity "Meteors" re-cast for a weather network). Positions are
// deterministic so server and client agree and the pattern doesn't reshuffle on re-render.
export default function Rain({ count = 22 }) {
  const drops = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => {
        const seed = (i * 9301 + 49297) % 233280;
        const r = seed / 233280;
        return {
          left: `${(i / count) * 110 + r * 8}%`,
          delay: `${(r * 6).toFixed(2)}s`,
          duration: `${(2.2 + r * 2.6).toFixed(2)}s`,
          opacity: 0.35 + r * 0.5,
        };
      }),
    [count],
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {drops.map((drop, i) => (
        <span
          key={i}
          className="rain-drop"
          style={{ left: drop.left, animationDelay: drop.delay, animationDuration: drop.duration, opacity: drop.opacity }}
        />
      ))}
    </div>
  );
}
