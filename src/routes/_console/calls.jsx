import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { AudioLines, GitBranch, PhoneCall, ScanSearch } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import VoiceConsole from "@/components/VoiceConsole";
import CallLogList from "@/components/CallLogList";
import { fetchAnomalies, fetchCalls, fetchStations } from "@/lib/data";

export const Route = createFileRoute("/_console/calls")({
  component: CallsPage,
  validateSearch: (search) => ({
    station: typeof search.station === "string" ? search.station : typeof search.stationId === "string" ? search.stationId : undefined,
    incidentId: typeof search.incidentId === "string" ? search.incidentId : undefined,
  }),
  head: () => ({ meta: [{ title: "Voice checks — SkyGuard Voice" }] }),
});

const STEPS = [
  { step: "01", icon: ScanSearch, title: "Flag", body: "A reading breaks the station's own 24-hour range and disagrees with its neighbours." },
  { step: "02", icon: PhoneCall, title: "Call", body: "The caretaker's phone rings on the ordinary network — 2G is enough, no app needed." },
  { step: "03", icon: AudioLines, title: "Understand", body: "Speech is parsed for weather or equipment words, with a menu key as the fallback." },
  { step: "04", icon: GitBranch, title: "Route", body: "A weather alert goes to the officer, a fault becomes a repair ticket, anything unclear is reviewed." },
];

function CallsPage() {
  const { station, incidentId } = Route.useSearch();
  const stationsQuery = useQuery({ queryKey: ["stations"], queryFn: fetchStations });
  const anomaliesQuery = useQuery({ queryKey: ["anomalies"], queryFn: fetchAnomalies });
  const callsQuery = useQuery({ queryKey: ["calls"], queryFn: fetchCalls });

  const stations = stationsQuery.data || [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Voice-first triage"
        title="Voice checks"
        description="Place a call, answer as the caretaker would, and watch the decision form. Telephony and speech recognition run in simulation until a provider is connected, so every step is visible and nothing leaves the app."
      />

      <div className="relative">
        {/* The pipeline rail with a pulse of light travelling Flag → Route */}
        <div className="pointer-events-none absolute left-[12%] right-[12%] top-[34px] hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent xl:block">
          <motion.span
            className="absolute -top-[2px] h-[5px] w-24 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent blur-[1px]"
            animate={{ left: ["-10%", "100%"] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <Stagger className="relative grid gap-3 sm:grid-cols-2 xl:grid-cols-4" stagger={0.1}>
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step} className="panel group p-4">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 text-primary ring-1 ring-primary/30 transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5 drop-shadow-[0_0_6px_hsl(var(--primary)/0.8)]" />
                  </span>
                  <div>
                    <p className="num text-[10.5px] text-primary">Step {item.step}</p>
                    <p className="font-heading text-[15px] font-semibold text-foreground">{item.title}</p>
                  </div>
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">{item.body}</p>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <VoiceConsole
          stations={stations}
          anomalies={anomaliesQuery.data || []}
          initialStationId={station}
          incidentId={incidentId}
        />
        <CallLogList calls={callsQuery.data || []} />
      </div>
    </div>
  );
}