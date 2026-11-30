import { motion } from "framer-motion";
import TextEffect from "@/components/fx/TextEffect";

export default function PageHeader({ eyebrow, title, description, children }) {
  return (
    <div className="flex flex-col gap-5 pb-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-[17rem] flex-1 space-y-3">
        {eyebrow && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary backdrop-blur-xl"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
            {eyebrow}
          </motion.p>
        )}
        <TextEffect
          as="h1"
          className="font-heading text-[28px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px]"
          segmentClassName="ink-gradient pb-1"
        >
          {title}
        </TextEffect>
        {description && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="max-w-[64ch] text-[14px] leading-relaxed text-muted-foreground text-pretty"
          >
            {description}
          </motion.p>
        )}
      </div>
      {children && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex shrink-0 flex-wrap items-center gap-2"
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}
