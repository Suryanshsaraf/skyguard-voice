import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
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
      <p className="eyebrow">Officer decision</p>
      <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{DECISION_NOTE}</p>
      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Note for the audit trail (optional)"
        className="mt-3 min-h-[64px] border-border bg-background/60 text-xs"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" className="rounded-full" onClick={() => act("confirm_weather")} disabled={Boolean(busy)}>
          {busy === "confirm_weather" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          Confirm weather alert
        </Button>
        <Button size="sm" variant="outline" className="rounded-full border-border" onClick={() => act("confirm_fault")} disabled={Boolean(busy)}>
          {busy === "confirm_fault" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          Mark sensor fault
        </Button>
        {closed ? (
          <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => act("reopen")} disabled={Boolean(busy)}>
            Reopen
          </Button>
        ) : (
          <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => act("close")} disabled={Boolean(busy)}>
            Close incident
          </Button>
        )}
      </div>
    </div>
  );
}