import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

// Reference codes resolve out of scrambled glyphs, like a teletype locking on
// (ReactBits "DecryptedText" / Motion Primitives "TextScramble").
const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789-#/";

export default function DecryptText({ text, className, speed = 28 }) {
  const reduce = useReducedMotion();
  const target = String(text ?? "");
  const [shown, setShown] = useState(target);

  useEffect(() => {
    if (reduce || !target) {
      setShown(target);
      return undefined;
    }
    let frame = 0;
    const total = target.length * 3;
    const id = setInterval(() => {
      frame += 1;
      const settled = Math.floor(frame / 3);
      setShown(
        target
          .split("")
          .map((char, i) => (i < settled || char === " " ? char : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(""),
      );
      if (frame >= total) {
        clearInterval(id);
        setShown(target);
      }
    }, speed);
    return () => clearInterval(id);
  }, [target, reduce, speed]);

  return (
    <span className={className} aria-label={target}>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}
