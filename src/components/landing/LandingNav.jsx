import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { Radar } from "lucide-react";
import { Button } from "@/components/ui/button";
import BorderBeam from "@/components/fx/BorderBeam";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#problem", label: "Why" },
  { href: "#how", label: "How it works" },
  { href: "#languages", label: "Languages" },
  { href: "#features", label: "Features" },
  { href: "#roles", label: "Who it's for" },
];

export default function LandingNav() {
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (value) => setScrolled(value > 40));

  return (
    <>
      <motion.div
        style={{ scaleX: progress }}
        className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-primary via-info to-primary shadow-[0_0_12px_hsl(var(--primary))]"
      />
      <header className="fixed inset-x-0 top-3 z-50 px-3 sm:px-5">
        <nav
          className={cn(
            "mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full px-3 py-2 transition-all duration-500 sm:px-4",
            scrolled ? "border border-border/80 bg-card/70 shadow-[0_12px_40px_-20px_hsl(0_0%_0%/0.8)] backdrop-blur-2xl" : "border border-transparent",
          )}
          aria-label="Landing"
        >
          <a href="#top" className="flex items-center gap-2.5">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 via-primary/10 to-transparent ring-1 ring-primary/40">
              <BorderBeam duration={6} width={1} />
              <Radar className="h-4.5 w-4.5 text-primary" />
            </span>
            <span className="ink-gradient font-heading text-[16px] font-semibold tracking-tight">SkyGuard Voice</span>
          </a>
          <ul className="hidden items-center gap-1 md:flex">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-full px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <Button asChild size="sm" className="h-9 rounded-full px-4">
            <Link to="/overview">Open console</Link>
          </Button>
        </nav>
      </header>
    </>
  );
}
