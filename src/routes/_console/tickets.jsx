import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Wrench } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import TicketCard from "@/components/TicketCard";
import { fetchTickets } from "@/lib/data";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_console/tickets")({
  component: TicketsPage,
  head: () => ({ meta: [{ title: "Maintenance — SkyGuard Voice" }] }),
});

function TicketsPage() {
  const { user } = useView();
  const ticketsQuery = useQuery({ queryKey: ["tickets"], queryFn: fetchTickets });
  const tickets = ticketsQuery.data || [];
  const active = tickets.filter((ticket) => ticket.status !== "resolved");
  const resolved = tickets.filter((ticket) => ticket.status === "resolved");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${active.length} open · ${resolved.length} resolved`}
        title="Maintenance queue"
        description="Raised when a caretaker reports dust, a clogged gauge or a dead battery instead of weather. The reading is quarantined, never deleted, and the technician closes the loop."
      />

      {ticketsQuery.isLoading ? (
        <div className="panel flex items-center justify-center gap-2 p-16 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading queue…
        </div>
      ) : tickets.length === 0 ? (
        <div className="panel flex flex-col items-center gap-2 p-12 text-center">
          <Wrench className="h-5 w-5 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">No repair tickets. A fault reply during a voice check opens one.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="eyebrow">Active</p>
            {active.length === 0 ? (
              <div className="panel p-6 text-center text-xs text-muted-foreground">Nothing waiting on a technician.</div>
            ) : (
              <div className="grid gap-3 xl:grid-cols-2">
                {active.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} assignee={user?.full_name} />
                ))}
              </div>
            )}
          </div>

          {resolved.length > 0 && (
            <div className="space-y-3">
              <p className="eyebrow">Resolved</p>
              <div className="grid gap-3 xl:grid-cols-2">
                {resolved.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} assignee={user?.full_name} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}