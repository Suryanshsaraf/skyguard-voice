import { Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Ticket as TicketIcon, TriangleAlert } from "lucide-react";
import ConfidenceBar from "@/components/ConfidenceBar";
import RadialGauge from "@/components/fx/RadialGauge";
import { Button } from "@/components/ui/button";

const ICON = { weather: TriangleAlert, fault: TicketIcon, review: CheckCircle2 };
const TONE = {
  weather: "border-alert/30 bg-alert/5",
  fault: "border-maintenance/30 bg-maintenance/5",
  review: "border-watch/30 bg-watch/5",
};

export default function CallResultCard({ result, onReset }) {
  const Icon = ICON[result.outcome] || CheckCircle2;
  const facts = result.extractedFacts;

  return (
    <div className={`animate-rise-in rounded-xl border p-4 ${TONE[result.outcome] || "border-border"}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background/60">
          <Icon className="h-5 w-5 text-foreground" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-[17px] font-semibold tracking-tight text-foreground">{result.title}</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{result.body}</p>
        </div>
        <RadialGauge value={result.confidence} size={74} stroke={6} label="Confidence" className="hidden shrink-0 sm:flex" />
      </div>

      {result.needsConfirmation && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-watch/30 bg-watch/10 px-3 py-2 text-[11px] text-watch">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Low-confidence or ambiguous reply — caretaker confirmation requested and routed for officer review. You can edit the transcript inside {result.reference}.
          </span>
        </div>
      )}

      {facts && (
        <div className="mt-3 grid gap-2 rounded-lg border border-border bg-background/50 p-3 sm:grid-cols-3">
          <div>
            <p className="eyebrow">Observed weather</p>
            <p className="mt-0.5 text-[11px] font-medium text-foreground">{facts.observedWeather}</p>
          </div>
          <div>
            <p className="eyebrow">Equipment status</p>
            <p className="mt-0.5 text-[11px] font-medium text-foreground">{facts.equipmentStatus}</p>
          </div>
          <div>
            <p className="eyebrow">Power &amp; wiring</p>
            <p className="mt-0.5 text-[11px] font-medium text-foreground">{facts.powerStatus}</p>
          </div>
        </div>
      )}

      <div className="mt-4 space-y-3">
        <ConfidenceBar value={result.confidence} label={`Decision confidence · ASR ${Math.round((result.asrConfidence || 0) * 100)}%`} />
        {result.keywords?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {result.keywords.map((keyword) => (
              <span key={keyword} className="rounded-full border border-border bg-background/60 px-2 py-0.5 text-[10px] text-muted-foreground">
                {keyword}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button asChild size="sm" variant="outline" className="rounded-full border-border">
          <Link to="/incidents/$incidentId" params={{ incidentId: result.incidentId }}>
            Open {result.reference}
          </Link>
        </Button>
        {result.ticketReference && (
          <Button asChild size="sm" variant="outline" className="rounded-full border-border">
            <Link to="/tickets">{result.ticketReference}</Link>
          </Button>
        )}
        <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={onReset}>
          New check
        </Button>
      </div>
    </div>
  );
}
