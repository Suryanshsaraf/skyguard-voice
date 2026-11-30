import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import NumberTicker from "@/components/fx/NumberTicker";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------------------------------------
 * ScrollReveal — each word brightens as the paragraph scrolls through the viewport
 * (ReactBits "ScrollReveal").
 * ---------------------------------------------------------------------------------------------- */
function RevealWord({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const blur = useTransform(progress, range, [4, 0]);
  const filter = useTransform(blur, (value) => `blur(${value}px)`);
  return (
    <motion.span style={{ opacity, filter }} className="inline-block whitespace-pre">
      {children}
    </motion.span>
  );
}

export function ScrollReveal({ text, className, highlight = [] }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((word, i) => {
        const start = i / words.length;
        const end = start + 1 / words.length;
        const hot = highlight.some((h) => word.toLowerCase().includes(h));
        return (
          <span key={i} aria-hidden="true">
            <RevealWord progress={scrollYProgress} range={[start, end]}>
              <span className={hot ? "text-primary" : undefined}>{word}</span>
            </RevealWord>{" "}
          </span>
        );
      })}
    </p>
  );
}

/* ------------------------------------------------------------------------------------------------
 * VelocityMarquee — an endless row whose speed and direction follow how fast you scroll
 * (ReactBits "ScrollVelocity" / framer "scroll velocity" pattern).
 * ---------------------------------------------------------------------------------------------- */
const wrap = (min, max, v) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

export function VelocityMarquee({ children, baseVelocity = -2, className }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-25, -50, v)}%`);
  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let moveBy = direction.current * baseVelocity * (delta / 1000);
    if (velocityFactor.get() < 0) direction.current = -1;
    else if (velocityFactor.get() > 0) direction.current = 1;
    moveBy += direction.current * moveBy * velocityFactor.get();
    baseX.set(baseX.get() + moveBy);
  });

  return (
    <div className={cn("flex overflow-hidden whitespace-nowrap", className)}>
      <motion.div className="flex shrink-0 gap-4" style={{ x }}>
        {[0, 1, 2, 3].map((copy) => (
          <div key={copy} className="flex shrink-0 gap-4" aria-hidden={copy > 0 ? "true" : undefined}>
            {children}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Tilt — the card leans toward the pointer (Motion Primitives "Tilt").
 * ---------------------------------------------------------------------------------------------- */
export function Tilt({ children, className, max = 8 }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(y, [0, 1], [max, -max]), { stiffness: 220, damping: 22 });
  const rotateY = useSpring(useTransform(x, [0, 1], [-max, max]), { stiffness: 220, damping: 22 });

  const onMove = (event) => {
    if (reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - rect.left) / rect.width);
    y.set((event.clientY - rect.top) / rect.height);
  };
  const reset = () => {
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={reset}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Magnetic — the element drifts toward the pointer when it comes close (Motion Primitives).
 * ---------------------------------------------------------------------------------------------- */
export function Magnetic({ children, strength = 0.35, className }) {
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 260, damping: 18 });
  const y = useSpring(0, { stiffness: 260, damping: 18 });
  const onMove = (event) => {
    if (reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength);
  };
  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      style={{ x, y }}
      className={cn("inline-block", className)}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * TextLoop — cycles through words with a vertical blur swap (Motion Primitives "TextLoop").
 * ---------------------------------------------------------------------------------------------- */
export function TextLoop({ items, interval = 2200, className }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduce) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), interval);
    return () => clearInterval(id);
  }, [items.length, interval, reduce]);

  return (
    <span className={cn("relative inline-grid overflow-hidden align-bottom", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={index}
          initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="col-start-1 row-start-1"
        >
          {items[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Typewriter — types a string out once it is on screen.
 * ---------------------------------------------------------------------------------------------- */
export function useTypewriter(text, { speed = 32, start = true } = {}) {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (!start) return undefined;
    if (reduce) {
      setCount(text.length);
      return undefined;
    }
    setCount(0);
    const id = setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          clearInterval(id);
          return c;
        }
        return c + 1;
      });
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, start, reduce]);
  return { shown: text.slice(0, count), done: count >= text.length };
}

/* ------------------------------------------------------------------------------------------------
 * InViewNumber — counts up the first time it scrolls into view (ReactBits "CountUp").
 * ---------------------------------------------------------------------------------------------- */
export function InViewNumber({ value, decimals = 0, suffix = "", className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  return (
    <span ref={ref} className={className}>
      <NumberTicker value={inView ? value : 0} decimals={decimals} suffix={suffix} />
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Reveal — rise + un-blur once on entering the viewport (Motion Primitives "InView").
 * ---------------------------------------------------------------------------------------------- */
export function Reveal({ children, className, delay = 0, y = 24, as = "div" }) {
  const Tag = motion[as] || motion.div;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
      viewport={{ once: true, margin: "-12% 0px" }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Lamp — two conic beams that open up as the section arrives (Aceternity "Lamp").
 * ---------------------------------------------------------------------------------------------- */
export function Lamp({ className }) {
  return (
    <div className={cn("pointer-events-none relative flex h-56 w-full items-center justify-center", className)} aria-hidden="true">
      <motion.div
        initial={{ opacity: 0.4, width: "12rem" }}
        whileInView={{ opacity: 1, width: "32rem" }}
        viewport={{ once: true }}
        transition={{ delay: 0.2, duration: 1, ease: "easeInOut" }}
        style={{ backgroundImage: "conic-gradient(from 70deg at center top, hsl(var(--primary)), transparent, transparent)" }}
        className="absolute right-1/2 top-0 h-56 max-w-[46vw] [mask-image:linear-gradient(to_bottom,white,transparent)]"
      />
      <motion.div
        initial={{ opacity: 0.4, width: "12rem" }}
        whileInView={{ opacity: 1, width: "32rem" }}
        viewport={{ once: true }}
        transition={{ delay: 0.2, duration: 1, ease: "easeInOut" }}
        style={{ backgroundImage: "conic-gradient(from 290deg at center top, transparent, transparent, hsl(var(--primary)))" }}
        className="absolute left-1/2 top-0 h-56 max-w-[46vw] [mask-image:linear-gradient(to_bottom,white,transparent)]"
      />
      <motion.div
        initial={{ width: "8rem" }}
        whileInView={{ width: "24rem" }}
        viewport={{ once: true }}
        transition={{ delay: 0.2, duration: 1, ease: "easeInOut" }}
        className="absolute top-0 h-px max-w-[80vw] bg-primary shadow-[0_0_24px_4px_hsl(var(--primary)/0.8)]"
      />
      <div className="absolute top-0 h-40 w-[28rem] max-w-[80vw] -translate-y-1/2 rounded-full bg-primary/40 blur-3xl" />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Spotlight — a soft beam sweeping in from the top-left (Aceternity "Spotlight").
 * ---------------------------------------------------------------------------------------------- */
export function Spotlight({ className }) {
  return (
    <motion.svg
      aria-hidden="true"
      initial={{ opacity: 0, x: -80, y: -60 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 1.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={cn("pointer-events-none absolute", className)}
      viewBox="0 0 3787 2842"
      fill="none"
    >
      <g filter="url(#spotlight-blur)">
        <ellipse
          cx="1924.71"
          cy="273.501"
          rx="1924.71"
          ry="273.501"
          transform="matrix(-0.822377 -0.568943 -0.568943 0.822377 3631.88 2291.09)"
          fill="hsl(var(--primary))"
          fillOpacity="0.16"
        />
      </g>
      <defs>
        <filter id="spotlight-blur" x="0.86" y="0.84" width="3785.16" height="2840.26" filterUnits="userSpaceOnUse">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur stdDeviation="151" result="effect1" />
        </filter>
      </defs>
    </motion.svg>
  );
}
