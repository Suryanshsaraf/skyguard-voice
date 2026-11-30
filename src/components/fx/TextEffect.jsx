import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Blur-in, per-word (or per-character) text reveal — in the spirit of Motion Primitives' TextEffect
// and ReactBits' BlurText. Screen readers get the whole string via aria-label.
const segmentVariants = {
  hidden: { opacity: 0, y: 8, filter: "blur(10px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
};

export default function TextEffect({ children, as = "p", per = "word", delay = 0, className, segmentClassName }) {
  const text = String(children ?? "");
  const Tag = motion[as] || motion.p;
  const segments = per === "char" ? Array.from(text) : text.split(/(\s+)/);

  return (
    <Tag
      key={text}
      className={className}
      aria-label={text}
      initial="hidden"
      animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: per === "char" ? 0.018 : 0.055, delayChildren: delay } } }}
    >
      {segments.map((segment, index) =>
        /^\s+$/.test(segment) ? (
          <span key={index} aria-hidden="true">
            {" "}
          </span>
        ) : (
          <motion.span key={index} aria-hidden="true" variants={segmentVariants} className={cn("inline-block whitespace-pre", segmentClassName)}>
            {segment}
          </motion.span>
        ),
      )}
    </Tag>
  );
}
