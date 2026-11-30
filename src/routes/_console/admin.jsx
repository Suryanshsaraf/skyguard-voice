import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { Database, Loader2, Plus, Save, ShieldCheck, Sliders } from "lucide-react";
import BorderBeam from "@/components/fx/BorderBeam";
import { Stagger, StaggerItem } from "@/components/fx/Stagger";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatusPill from "@/components/StatusPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchAuditLogs, fetchSettings, fetchStations } from "@/lib/data";
import { saveDetectionSettings, saveStation } from "@/lib/server-fns";
import { DEFAULT_DETECTION_CONFIG, LANGUAGES } from "@/lib/skyguard";
import { clockOf, dayOf } from "@/lib/format";
import { useView } from "@/lib/view";

export const Route = createFileRoute("/_console/admin")({
  component: AdminPage,
  head: () => ({ meta: [{ title: "Admin & QC — SkyGuard Voice" }] }),
});

function ThresholdScale({ flag, medium, high }) {
  // A |z| ruler from 1.5 to 5 showing where readings get flagged and how severity is banded.
  const min = 1.5;
  const max = 5;
  const pos = (value) => `${Math.max(0, Math.min(100, ((Number(value) - min) / (max - min)) * 100))}%`;
  const marks = [flag, medium, high];
  return (
    <div className="mt-5 rounded-xl border border-border/70 bg-background/40 p-4">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground">Live severity bands</span>
        <span className="num">|z| {min} → {max}</span>
      </div>
      <div className="relative mt-4">
        <div className="relative h-3 overflow-hidden rounded-full bg-secondary">
          <motion.div className="absolute inset-y-0 left-0 bg-normal/40" initial={false} animate={{ width: pos(flag) }} />
          <motion.div className="absolute inset-y-0 bg-info/70" initial={false} animate={{ left: pos(flag), width: `calc(${pos(medium)} - ${pos(flag)})` }} />
          <motion.div className="absolute inset-y-0 bg-watch/80" initial={false} animate={{ left: pos(medium), width: `calc(${pos(high)} - ${pos(medium)})` }} />
          <motion.div className="absolute inset-y-0 right-0 bg-alert/80" initial={false} animate={{ left: pos(high) }} />
        </div>
        {marks.map((value, index) => (
          <motion.span
            key={index}
            className="absolute -top-1 h-5 w-px bg-foreground/60"
            initial={false}
            animate={{ left: pos(value) }}
          />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 text-[10.5px] font-medium text-foreground">
        {marks.map((value, index) => (
          <motion.span key={index} className="num absolute -translate-x-1/2" initial={false} animate={{ left: pos(value) }}>
            {Number(value).toFixed(1)}
          </motion.span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[10.5px] text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full bg-normal/40" />Not flagged</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full bg-info/70" />Low</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full bg-watch/80" />Medium</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full bg-alert/80" />High</span>
      </div>
    </div>
  );
}

function AdminPage() {
  const { role } = useView();
  const isAdmin = role === "admin";
  const queryClient = useQueryClient();
  const saveCfg = useServerFn(saveDetectionSettings);
  const upsertStation = useServerFn(saveStation);

  const settingsQuery = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });
  const stationsQuery = useQuery({ queryKey: ["stations"], queryFn: fetchStations });
  const auditQuery = useQuery({ queryKey: ["auditLogs"], queryFn: fetchAuditLogs });

  const [cfg, setCfg] = useState(DEFAULT_DETECTION_CONFIG);
  const [savingCfg, setSavingCfg] = useState(false);

  const [editingStation, setEditingStation] = useState(null);
  const [savingStation, setSavingStation] = useState(false);

  useEffect(() => {
    if (settingsQuery.data) {
      setCfg({ ...DEFAULT_DETECTION_CONFIG, ...settingsQuery.data });
    }
  }, [settingsQuery.data]);

  const handleSaveCfg = async (e) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      await saveCfg({
        data: {
          zThreshold: Number(cfg.zThreshold),
          mediumThreshold: Number(cfg.mediumThreshold),
          highThreshold: Number(cfg.highThreshold),
          neighborRadiusKm: Number(cfg.neighborRadiusKm),
          confidenceReviewCutoff: Number(cfg.confidenceReviewCutoff),
          autoQuarantineOnFault: Boolean(cfg.autoQuarantineOnFault),
        },
      });
      toast.success("Detection thresholds & QC policy saved");
      queryClient.invalidateQueries();
    } catch (err) {
      toast.error(err?.message || "Could not save settings");
    } finally {
      setSavingCfg(false);
    }
  };

  const handleSaveStation = async (e) => {
    e.preventDefault();
    if (!editingStation) return;
    setSavingStation(true);
    try {
      await upsertStation({
        data: {
          id: editingStation.id || undefined,
          code: editingStation.code.trim(),
          name: editingStation.name.trim(),
          district: editingStation.district.trim(),
          latitude: Number(editingStation.latitude),
          longitude: Number(editingStation.longitude),
          caretaker_name: editingStation.caretaker_name.trim(),
          caretaker_contact: editingStation.caretaker_contact.trim(),
          language: editingStation.language,
          status: editingStation.status,
        },
      });
      toast.success(editingStation.id ? "Station updated" : "Station added");
      setEditingStation(null);
      queryClient.invalidateQueries();
    } catch (err) {
      toast.error(err?.message || "Could not save station");
    } finally {
      setSavingStation(false);
    }
  };

  const stations = stationsQuery.data || [];
  const auditLogs = auditQuery.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Network governance & quality control"
        title="Admin, thresholds & audit log"
        description="Configure anomaly z-score thresholds, 600 km spatial comparison radius, caretaker language defaults, and inspect the immutable QC audit trail."
      >
        {isAdmin && (
          <Button
            size="sm"
            className="rounded-full"
            onClick={() =>
              setEditingStation({
                code: "",
                name: "",
                district: "",
                latitude: 20.5,
                longitude: 78.9,
                caretaker_name: "",
                caretaker_contact: "+91 ",
                language: "hindi",
                status: "normal",
              })
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add station
          </Button>
        )}
      </PageHeader>

      <Stagger className="grid gap-6 lg:grid-cols-12" stagger={0.1}>
        <StaggerItem as="section" className="panel p-5 lg:col-span-5">
          <div className="flex items-center gap-3 border-b border-border/70 pb-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/30">
              <Sliders className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="eyebrow">Detection & QC policy</p>
              <h2 className="font-heading text-[16px] font-semibold text-foreground">Thresholds & guardrails</h2>
            </div>
          </div>

          <form onSubmit={handleSaveCfg} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="eyebrow block">Flag |z| &ge;</label>
                <Input
                  type="number"
                  step="0.1"
                  value={cfg.zThreshold}
                  disabled={!isAdmin}
                  onChange={(e) => setCfg({ ...cfg, zThreshold: e.target.value })}
                  className="mt-1 h-9 border-border bg-background/60 text-xs"
                />
              </div>
              <div>
                <label className="eyebrow block">Neighbour radius (km)</label>
                <Input
                  type="number"
                  step="50"
                  value={cfg.neighborRadiusKm}
                  disabled={!isAdmin}
                  onChange={(e) => setCfg({ ...cfg, neighborRadiusKm: e.target.value })}
                  className="mt-1 h-9 border-border bg-background/60 text-xs"
                />
              </div>
              <div>
                <label className="eyebrow block">Medium severity &ge;</label>
                <Input
                  type="number"
                  step="0.1"
                  value={cfg.mediumThreshold}
                  disabled={!isAdmin}
                  onChange={(e) => setCfg({ ...cfg, mediumThreshold: e.target.value })}
                  className="mt-1 h-9 border-border bg-background/60 text-xs"
                />
              </div>
              <div>
                <label className="eyebrow block">High severity &ge;</label>
                <Input
                  type="number"
                  step="0.1"
                  value={cfg.highThreshold}
                  disabled={!isAdmin}
                  onChange={(e) => setCfg({ ...cfg, highThreshold: e.target.value })}
                  className="mt-1 h-9 border-border bg-background/60 text-xs"
                />
              </div>
              <div>
                <label className="eyebrow block">Review cutoff</label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.3"
                  max="0.95"
                  value={cfg.confidenceReviewCutoff}
                  disabled={!isAdmin}
                  onChange={(e) => setCfg({ ...cfg, confidenceReviewCutoff: e.target.value })}
                  className="mt-1 h-9 border-border bg-background/60 text-xs"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.autoQuarantineOnFault)}
                    disabled={!isAdmin}
                    onChange={(e) => setCfg({ ...cfg, autoQuarantineOnFault: e.target.checked })}
                    className="h-4 w-4 rounded border-border"
                  />
                  Auto-quarantine fault readings
                </label>
              </div>
            </div>

            <ThresholdScale flag={cfg.zThreshold} medium={cfg.mediumThreshold} high={cfg.highThreshold} />

            {isAdmin ? (
              <Button size="sm" type="submit" className="rounded-full" disabled={savingCfg}>
                {savingCfg ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
                Save policy
              </Button>
            ) : (
              <p className="text-[11px] text-muted-foreground">Switch to Network Admin in the header to modify policy.</p>
            )}
          </form>

        </StaggerItem>

        <StaggerItem as="section" className="panel p-5 lg:col-span-7">
          <div className="flex items-center gap-3 border-b border-border/70 pb-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/30">
              <Database className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="eyebrow">Station & caretaker registry</p>
              <h2 className="font-heading text-[16px] font-semibold text-foreground">Manage stations ({stations.length})</h2>
            </div>
          </div>

          {editingStation && (
            <form onSubmit={handleSaveStation} className="relative mt-4 animate-rise-in space-y-3 rounded-xl border border-primary/30 bg-gradient-to-b from-primary/10 to-transparent p-4">
              <BorderBeam duration={5} />
              <p className="eyebrow">{editingStation.id ? `Edit ${editingStation.code}` : "New AWS station"}</p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input placeholder="Code (e.g. JAI-09)" value={editingStation.code} onChange={(e) => setEditingStation({ ...editingStation, code: e.target.value })} className="h-8 text-xs" required />
                <Input placeholder="Station name" value={editingStation.name} onChange={(e) => setEditingStation({ ...editingStation, name: e.target.value })} className="h-8 text-xs" required />
                <Input placeholder="District, State" value={editingStation.district} onChange={(e) => setEditingStation({ ...editingStation, district: e.target.value })} className="h-8 text-xs" required />
                <Input placeholder="Caretaker name" value={editingStation.caretaker_name} onChange={(e) => setEditingStation({ ...editingStation, caretaker_name: e.target.value })} className="h-8 text-xs" required />
                <Input placeholder="Phone (+91 ...)" value={editingStation.caretaker_contact} onChange={(e) => setEditingStation({ ...editingStation, caretaker_contact: e.target.value })} className="h-8 text-xs" required />
                <Select value={editingStation.language} onValueChange={(v) => setEditingStation({ ...editingStation, language: v })}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(LANGUAGES).map(([k, m]) => (
                      <SelectItem key={k} value={k} className="text-xs">{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input type="number" step="0.001" placeholder="Latitude" value={editingStation.latitude} onChange={(e) => setEditingStation({ ...editingStation, latitude: e.target.value })} className="h-8 text-xs" required />
                <Input type="number" step="0.001" placeholder="Longitude" value={editingStation.longitude} onChange={(e) => setEditingStation({ ...editingStation, longitude: e.target.value })} className="h-8 text-xs" required />
                <Select value={editingStation.status} onValueChange={(v) => setEditingStation({ ...editingStation, status: v })}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["normal", "watch", "alert", "maintenance"].map((s) => (
                      <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button size="sm" type="submit" className="rounded-full" disabled={savingStation}>
                  {savingStation && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                  Save station
                </Button>
                <Button size="sm" type="button" variant="ghost" className="rounded-full" onClick={() => setEditingStation(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="py-2 pr-3">Station</th>
                  <th className="py-2 pr-3">Caretaker</th>
                  <th className="py-2 pr-3">Language</th>
                  <th className="py-2 pr-3">Status</th>
                  {isAdmin && <th className="py-2 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stations.map((st) => (
                  <tr key={st.id} className="row-hover">
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-foreground">{st.code} · {st.name}</p>
                      <p className="text-[10px] text-muted-foreground">{st.district}</p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="text-foreground">{st.caretaker_name}</p>
                      <p className="num text-[10px] text-muted-foreground">{st.caretaker_contact}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{LANGUAGES[st.language]?.label || st.language}</td>
                    <td className="py-2.5 pr-3"><StatusPill status={st.status} /></td>
                    {isAdmin && (
                      <td className="py-2.5 text-right">
                        <Button size="sm" variant="ghost" className="h-7 rounded-full px-2.5 text-[11px]" onClick={() => setEditingStation({ ...st })}>
                          Edit
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StaggerItem>
      </Stagger>

      <section className="panel p-5">
        <div className="flex items-center gap-3 border-b border-border/70 pb-4">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-normal/10 text-normal ring-1 ring-normal/30">
            <ShieldCheck className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="eyebrow">Immutable quality-control ledger · append-only</p>
            <h2 className="font-heading text-[16px] font-semibold text-foreground">Audit log ({auditLogs.length})</h2>
          </div>
        </div>
        <ul className="relative mt-3 border-l border-border/70 pl-5">
          {auditLogs.map((log, index) => (
            <motion.li
              key={log.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(index, 12) * 0.035, duration: 0.4 }}
              className="relative flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <span
                className={
                  index === 0
                    ? "absolute -left-[25px] top-4 h-2 w-2 rounded-full bg-primary ring-4 ring-primary/15"
                    : "absolute -left-[23.5px] top-[18px] h-1.5 w-1.5 rounded-full bg-border-strong"
                }
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                    {log.action}
                  </span>
                  <span className="text-xs font-medium text-foreground">{log.target}</span>
                  <span className="text-[11px] text-muted-foreground">by {log.actor}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{log.detail}</p>
              </div>
              <span className="num shrink-0 text-[10px] text-muted-foreground">
                {dayOf(log.timestamp)} {clockOf(log.timestamp)}
              </span>
            </motion.li>
          ))}
        </ul>
      </section>
    </div>
  );
}
