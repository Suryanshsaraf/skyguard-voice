import { Link } from "@tanstack/react-router";
import { CheckCircle2, Ticket as TicketIcon, TriangleAlert } from "lucide-react";
import ConfidenceBar from "@/components/ConfidenceBar";
import { Button } from "@/components/ui/button";

const ICON = { weather: TriangleAlert, fault: TicketIcon, review: CheckCircle2 };
const TONE = {
  weather: "border-rose-500/30 bg-rose-500/5",
  fault: "border-violet-500/30 bg-violet-500/5",
  review: "border-amber-500/30 bg-amber-500/5",
};

export default function CallResultCard({ result, onReset }) {
  const Icon = ICON[result.outcome] || CheckCircle2;
  return (
    <div className={`animate-soft-in rounded-xl border p-4 ${TONE[result.outcome] || "border-border"}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background/60">
          <Icon className="h-4 w-4 text-foreground" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-sm font-medium text-foreground">{result.title}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{result.body}</p>
        </div>
      </div>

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