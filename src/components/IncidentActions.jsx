import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RotateCcw, ShieldAlert, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { resolveIncident } from "@/lib/server-fns";
import { DECISION_NOTE } from "@/lib/skyguard";

export default function IncidentActions({ incident }) {
  const queryClient = useQueryClient();
  const resolve = useServerFn(resolveIncident);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(null);

  const act = async (action) => {
    setBusy(action);
    try {
      await resolve({ data: { incidentId: incident.id, action, note: note.trim() || undefined } });
      queryClient.invalidateQueries();
      setNote("");
      toast.success("Incident updated");
    } catch (error) {
      toast.error(error?.message || "Could not update the incident");
    } finally {
      setBusy(null);
    }
  };

  const closed = incident.status === "closed";

  return (
    <div className="panel p-4">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 text-primary" />
        <p className="font-heading text-sm font-semibold text-foreground">Officer decision</p>
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{DECISION_NOTE}</p>

      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Note for the audit trail (optional)"
        className="mt-3 min-h-[64px] border-border bg-background/60 text-xs"
      />

      {/* Confirming a public weather alert is the consequential action — given the most weight. */}
      <button
        type="button"
        onClick={() => act("confirm_weather")}
        disabled={Boolean(busy)}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-alert/50 bg-alert/15 px-4 py-2.5 text-sm font-semibold text-alert transition-colors hover:bg-alert/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50"
      >
        {busy === "confirm_weather" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />}
        Confirm weather alert
      </button>
      <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">
        Escalates to a public weather alert for the district. Recorded in the audit log.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" className="rounded-full border-border" onClick={() => act("confirm_fault")} disabled={Boolean(busy)}>
          {busy === "confirm_fault" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wrench className="h-3.5 w-3.5" />}
          Mark sensor fault
        </Button>
        {closed ? (
          <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => act("reopen")} disabled={Boolean(busy)}>
            {busy === "reopen" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
            Reopen
          </Button>
        ) : (
          <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => act("close")} disabled={Boolean(busy)}>
            {busy === "close" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
            Close incident
          </Button>
        )}
      </div>
    </div>
  );
}
