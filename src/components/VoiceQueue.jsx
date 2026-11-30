import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowUpRight, PhoneCall } from "lucide-react";
import SectionHeader from "@/components/SectionHeader";
import SeverityMeter from "@/components/SeverityMeter";
import { cn } from "@/lib/utils";

const PARAM_LABEL = { pressure: "Pressure", temperature: "Temperature", humidity: "Humidity" };
const RING = { high: "ring-alert/40 text-alert bg-alert/10", medium: "ring-watch/40 text-watch bg-watch/10", low: "ring-info/40 text-info bg-info/10" };

export default function VoiceQueue({ items = [] }) {
  return (
    <section className="panel flex flex-col overflow-hidden">
      <SectionHeader label="Awaiting ground truth" title="Voice check queue">
        <span className="num rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
          {items.length}
        </span>
      </SectionHeader>
      <ul className="divide-y divide-border/70">
        {items.length === 0 && (
          <li className="px-5 py-8 text-center text-xs text-muted-foreground">No open anomalies. Every station is nominal.</li>
        )}
        {items.map((item, index) => (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + index * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="group row-hover flex items-center gap-3 px-5 py-3.5"
          >
            <span className={cn("relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1", RING[item.severity] || RING.low)}>
              {item.severity === "high" && <span className="absolute inset-0 rounded-xl ring-1 ring-alert/50 motion-safe:animate-ring-pulse" />}
              <PhoneCall className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">
                <span className="num">{item.station_code}</span> · {PARAM_LABEL[item.parameter] || item.parameter}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {item.station_name} · {item.detected_at}
              </p>
            </div>
            <SeverityMeter severity={item.severity} />
          </motion.li>
        ))}
      </ul>
      <div className="mt-auto border-t border-border/70 px-5 py-3">
        <Link to="/calls" className="group/link inline-flex items-center gap-1 text-[12px] font-medium text-primary">
          Open voice console
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
        </Link>
      </div>
    </section>
  );
}
