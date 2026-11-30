import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Flame, UserCheck, Wrench } from "lucide-react";
import NumberTicker from "@/components/fx/NumberTicker";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import EmptyState, { WeatherGlyph } from "@/components/fx/EmptyState";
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
  const summary = [
    { label: "Open", value: active.filter((t) => t.status === "open").length, icon: Wrench, tone: "text-maintenance bg-maintenance/10 ring-maintenance/30" },
    { label: "Assigned", value: active.filter((t) => t.status === "assigned").length, icon: UserCheck, tone: "text-info bg-info/10 ring-info/30" },
    { label: "High priority", value: active.filter((t) => t.priority === "high").length, icon: Flame, tone: "text-alert bg-alert/10 ring-alert/30" },
    { label: "Resolved", value: resolved.length, icon: CheckCircle2, tone: "text-normal bg-normal/10 ring-normal/30" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${active.length} open · ${resolved.length} resolved`}
        title="Maintenance queue"
        description="Raised when a caretaker reports dust, a clogged gauge or a dead battery instead of weather. The reading is quarantined, never deleted, and the technician closes the loop."
      />

      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-4" stagger={0.07}>
        {summary.map((item) => {
          const Icon = item.icon;
          return (
            <StaggerItem key={item.label} className="panel flex items-center gap-3 p-4">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${item.tone}`}>
                <Icon className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[26px] font-semibold leading-none text-foreground">
                  <NumberTicker value={item.value} />
                </p>
                <p className="mt-1 text-[11.5px] text-muted-foreground">{item.label}</p>
              </div>
            </StaggerItem>
          );
        })}
      </Stagger>

      {ticketsQuery.isLoading ? (
        <div className="panel flex flex-col items-center justify-center gap-2 p-16 text-xs">
          <WeatherGlyph mode="rain" />
          <span className="text-shimmer font-medium">Loading queue…</span>
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState title="No repair tickets" body="A fault reply during a voice check opens one automatically." />
      ) : (
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="flex items-center gap-2 font-heading text-[15px] font-semibold text-foreground">
              Active <span className="num rounded-full bg-secondary px-2 text-[11px] font-medium text-muted-foreground">{active.length}</span>
            </p>
            {active.length === 0 ? (
              <EmptyState title="Nothing waiting on a technician" body="Every repair ticket is resolved. Clear skies." />
            ) : (
              <Stagger className="grid gap-4 xl:grid-cols-2" stagger={0.05}>
                {active.map((ticket) => (
                  <StaggerItem key={ticket.id}>
                    <TicketCard ticket={ticket} assignee={user?.full_name} />
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </div>

          {resolved.length > 0 && (
            <div className="space-y-3">
              <p className="flex items-center gap-2 font-heading text-[15px] font-semibold text-foreground">
                Resolved <span className="num rounded-full bg-secondary px-2 text-[11px] font-medium text-muted-foreground">{resolved.length}</span>
              </p>
              <Stagger className="grid gap-4 xl:grid-cols-2" stagger={0.05}>
                {resolved.map((ticket) => (
                  <StaggerItem key={ticket.id}>
                    <TicketCard ticket={ticket} assignee={user?.full_name} />
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          )}
        </div>
      )}
    </div>
  );
}