import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StationCard from "@/components/StationCard";
import { Input } from "@/components/ui/input";
import Segmented from "@/components/fx/Segmented";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import EmptyState, { WeatherGlyph } from "@/components/fx/EmptyState";
import { fetchStations } from "@/lib/data";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_console/stations/")({
  component: StationsPage,
  head: () => ({ meta: [{ title: "Stations — SkyGuard Voice" }] }),
});

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "alert", label: "Alert", dot: "bg-alert" },
  { key: "watch", label: "Watch", dot: "bg-watch" },
  { key: "maintenance", label: "Maintenance", dot: "bg-maintenance" },
  { key: "normal", label: "Nominal", dot: "bg-normal" },
];

function StationsPage() {
  const { role, user } = useView();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const stationsQuery = useQuery({ queryKey: ["stations"], queryFn: fetchStations });

  const stations = useMemo(() => {
    const list = stationsQuery.data || [];
    const scoped = role === "caretaker" && user?.station_id ? list.filter((station) => station.id === user.station_id) : list;
    const needle = search.trim().toLowerCase();
    return scoped.filter((station) => {
      const matchesStatus = status === "all" || station.status === status;
      const matchesSearch =
        !needle ||
        [station.code, station.name, station.district, station.state, station.caretaker_name]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle));
      return matchesStatus && matchesSearch;
    });
  }, [stationsQuery.data, search, status, role, user?.station_id]);

  const scopedAll = useMemo(() => {
    const list = stationsQuery.data || [];
    return role === "caretaker" && user?.station_id ? list.filter((station) => station.id === user.station_id) : list;
  }, [stationsQuery.data, role, user?.station_id]);
  const filterOptions = STATUS_FILTERS.map((option) => ({
    ...option,
    count: option.key === "all" ? scopedAll.length : scopedAll.filter((station) => station.status === option.key).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${stationsQuery.data?.length || 0} sites · 2G voice coverage`}
        title="Automatic weather stations"
        description="Each site carries a caretaker, a language and a phone number. Anomalies are checked against the site's own history and its neighbours before anyone is called."
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="group relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search station, district or caretaker"
            aria-label="Search stations"
            className="h-10 rounded-full border-border bg-card/70 pl-10 text-[13px] backdrop-blur-xl"
          />
        </div>
        <Segmented options={filterOptions} value={status} onChange={setStatus} ariaLabel="Filter by status" />
      </div>

      {stationsQuery.isLoading ? (
        <div className="panel flex flex-col items-center justify-center gap-2 p-16 text-xs">
          <WeatherGlyph mode="rain" />
          <span className="text-shimmer font-medium">Loading stations…</span>
        </div>
      ) : stations.length === 0 ? (
        <EmptyState title="No stations match" body="Try a different status or clear the search to see the whole network." />
      ) : (
        <Stagger key={`${status}-${search}`} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" stagger={0.045}>
          {stations.map((station) => (
            <StaggerItem key={station.id}>
              <StationCard station={station} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}