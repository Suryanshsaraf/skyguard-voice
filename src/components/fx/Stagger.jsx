import { motion } from "framer-motion";

// Staggered entrance for a group (Motion Primitives "AnimatedGroup"). Wrap a list in <Stagger>
// and each item in <StaggerItem>; items rise and un-blur in sequence.
const container = (stagger, delay) => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger, delayChildren: delay } },
});

export const itemVariants = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
    transitionEnd: { filter: "none", transform: "none" },
  },
};

export function Stagger({ as = "div", stagger = 0.06, delay = 0, className, children, ...props }) {
  const Tag = motion[as] || motion.div;
  return (
    <Tag className={className} initial="hidden" animate="visible" variants={container(stagger, delay)} {...props}>
      {children}
    </Tag>
  );
}

export function StaggerItem({ as = "div", className, children, ...props }) {
  const Tag = motion[as] || motion.div;
  return (
    <Tag className={className} variants={itemVariants} {...props}>
      {children}
    </Tag>
  );
}
