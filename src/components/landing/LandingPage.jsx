import { useQuery } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import Aurora from "@/components/fx/Aurora";
import LandingNav from "@/components/landing/LandingNav";
import Hero from "@/components/landing/Hero";
import Problem from "@/components/landing/Problem";
import Showcase from "@/components/landing/Showcase";
import HowItWorks from "@/components/landing/HowItWorks";
import { Features, FinalCta, Footer, Languages, Numbers, Roles } from "@/components/landing/Sections";
import { fetchIncidents, fetchStations } from "@/lib/data";

// The product's scroll-driven landing page. It is always dark (data-theme on the wrapper),
// independent of the console's theme choice, and reads live demo data for its radar and mock.
export default function LandingPage() {
  const stationsQuery = useQuery({ queryKey: ["stations"], queryFn: fetchStations });
  const incidentsQuery = useQuery({ queryKey: ["incidents"], queryFn: fetchIncidents });
  const stations = stationsQuery.data || [];
  const incidents = incidentsQuery.data || [];

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" data-theme="dark" className="relative isolate min-h-screen overflow-x-clip bg-background font-body text-foreground antialiased">
        <Aurora />
        <LandingNav />
        <main>
          <Hero stations={stations} />
          <Problem />
          <Showcase stations={stations} incidents={incidents} />
          <HowItWorks />
          <Languages />
          <Numbers />
          <Features />
          <Roles />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
