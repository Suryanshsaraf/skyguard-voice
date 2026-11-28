import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import StatusPill from "@/components/StatusPill";
import { updateTicket } from "@/lib/server-fns";
import { ISSUE_LABELS } from "@/lib/skyguard";
import { clockOf, dayOf } from "@/lib/format";

export default function TicketCard({ ticket, assignee }) {
  const queryClient = useQueryClient();
  const update = useServerFn(updateTicket);
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(ticket.resolution_notes || "");
  const [busy, setBusy] = useState(null);

  const apply = async (status, assignedTo) => {
    setBusy(status);
    try {
      await update({ data: { ticketId: ticket.id, status, notes: notes.trim() || undefined, assignedTo } });
      queryClient.invalidateQueries();
      setOpen(false);
      toast.success(status === "resolved" ? "Ticket resolved" : "Ticket assigned");
    } catch (error) {
      toast.error(error?.message || "Could not update the ticket");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="num text-[10px] text-muted-foreground">{ticket.reference}</p>
          <p className="truncate font-heading text-sm font-medium text-foreground">{ticket.title}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {ticket.station_code} · {ticket.station_name} · opened {dayOf(ticket.opened_at)} {clockOf(ticket.opened_at)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusPill status={ticket.status} />
          <StatusPill status={ticket.priority} label={`${ticket.priority} priority`} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <span className="rounded-full border border-border px-2 py-0.5">{ISSUE_LABELS[ticket.issue] || "Other"}</span>
        <span>{ticket.assigned_to ? `Assigned to ${ticket.assigned_to}` : "Unassigned"}</span>
      </div>

      {ticket.resolution_notes && !open && (
        <p className="mt-2 rounded-lg border border-border bg-background/50 p-2 text-[11px] leading-relaxed text-muted-foreground">
          {ticket.resolution_notes}
        </p>
      )}

      {open ? (
        <div className="mt-3 space-y-2">
          <Textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="What did the technician find? e.g. Rain gauge cleared, tipping bucket moving freely."
            className="min-h-[64px] border-border bg-background/60 text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="rounded-full" onClick={() => apply("resolved")} disabled={Boolean(busy)}>
              {busy === "resolved" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Confirm resolved
            </Button>
            <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {ticket.status !== "resolved" && (
            <Button
              size="sm"
              variant="outline"
              className="rounded-full border-border"
              onClick={() => apply("assigned", assignee || "Field team")}
              disabled={Boolean(busy)}
            >
              {busy === "assigned" && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Assign to me
            </Button>
          )}
          {ticket.status !== "resolved" && (
            <Button size="sm" className="rounded-full" onClick={() => setOpen(true)}>
              Mark resolved
            </Button>
          )}
          {ticket.status === "resolved" && (
            <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => apply("open")}>
              Reopen ticket
            </Button>
          )}
        </div>
      )}
    </div>
  );
}