import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StationCard from "@/components/StationCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchStations } from "@/lib/data";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_console/stations/")({
  component: StationsPage,
  head: () => ({ meta: [{ title: "Stations — SkyGuard Voice" }] }),
});

const STATUS_FILTERS = ["all", "normal", "watch", "alert", "maintenance"];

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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${stationsQuery.data?.length || 0} sites · 2G voice coverage`}
        title="Automatic weather stations"
        description="Each site carries a caretaker, a language and a phone number. Anomalies are checked against the site's own history and its neighbours before anyone is called."
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search station, district or caretaker"
            className="h-9 border-border bg-card/60 pl-9 text-xs"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 w-full border-border bg-card/60 text-xs sm:w-[170px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((option) => (
              <SelectItem key={option} value={option} className="text-xs capitalize">
                {option === "all" ? "All statuses" : option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {stationsQuery.isLoading ? (
        <div className="panel flex items-center justify-center gap-2 p-16 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading stations…
        </div>
      ) : stations.length === 0 ? (
        <div className="panel p-10 text-center text-xs text-muted-foreground">No stations match this filter.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {stations.map((station) => (
            <StationCard key={station.id} station={station} />
          ))}
        </div>
      )}
    </div>
  );
}