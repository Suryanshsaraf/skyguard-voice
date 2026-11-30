import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import PageHeader from "@/components/PageHeader";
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
  { step: "01", title: "Flag", body: "A reading breaks the station's own 24-hour range and disagrees with its neighbours." },
  { step: "02", title: "Call", body: "The caretaker's phone rings on the ordinary network — 2G is enough, no app needed." },
  { step: "03", title: "Understand", body: "Speech is parsed for weather or equipment words, with a menu key as the fallback." },
  { step: "04", title: "Route", body: "A weather alert goes to the officer, a fault becomes a repair ticket, anything unclear is reviewed." },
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

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((item) => (
          <div key={item.step} className="panel p-3">
            <p className="num text-[10px] text-primary">{item.step}</p>
            <p className="mt-1 font-heading text-[13px] font-medium text-foreground">{item.title}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{item.body}</p>
          </div>
        ))}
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