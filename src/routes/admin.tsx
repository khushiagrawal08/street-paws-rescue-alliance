import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Check, ClipboardList, HeartHandshake, MapPin, PawPrint, RotateCw, Search, ShieldCheck, Users } from "lucide-react";

import { DashboardFrame, MetricTile, SectionHeading, UrgencyTag } from "@/components/pawsos";
import { RescueMap, type MapMarker } from "@/components/rescue-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/admin")({
  beforeLoad: requireAuth({ roles: ["admin"] }),
  head: () => ({ meta: [
    { title: "Network overview | PawSOS" },
    { name: "description", content: "Review open PawSOS reports, volunteer coverage, and rescue network activity." },
    { property: "og:title", content: "PawSOS network overview" },
    { property: "og:description", content: "A clear view of the reports and people coordinating local rescues." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AdminDashboard,
});

type RescueStatus = "open" | "assigned" | "in_progress" | "rescued" | "closed";
type RescuePriority = "low" | "normal" | "high" | "urgent";

type RescueRequest = {
  id: string;
  animal_type: string;
  condition: string;
  description: string;
  location: string | null;
  image_url: string | null;
  status: RescueStatus;
  priority: RescuePriority;
  created_at: string;
  reporter_id: string;
  assigned_volunteer_id: string | null;
  latitude: number | null;
  longitude: number | null;
  reporter_profile: { full_name: string; email: string | null } | null;
  assigned_volunteer_profile: { profile_id: string; profiles: { full_name: string } | null } | null;
};

type Volunteer = {
  id: string;
  profile_id: string;
  availability: boolean;
  profile: { full_name: string; email: string | null } | null;
};

type Ngo = {
  id: string;
  name: string;
  address: string | null;
  contact: string | null;
};

const statusLabel: Record<RescueStatus, string> = {
  open: "Awaiting assignment",
  assigned: "Assigned",
  in_progress: "In progress",
  rescued: "Rescued",
  closed: "Closed",
};

const statusFilterOptions: { value: RescueStatus | "all"; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Awaiting assignment" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In progress" },
  { value: "rescued", label: "Rescued" },
  { value: "closed", label: "Closed" },
];

const animalTypeOptions = ["Dog", "Cat", "Bird", "Other / unsure"];

const priorityToUrgency: Record<RescuePriority, "Urgent" | "Needs help" | "Safe"> = {
  urgent: "Urgent",
  high: "Urgent",
  normal: "Needs help",
  low: "Safe",
};

const nextStage: Partial<Record<RescueStatus, RescueStatus>> = {
  assigned: "in_progress",
  in_progress: "rescued",
  rescued: "closed",
};

const stageAction: Partial<Record<RescueStatus, string>> = {
  assigned: "Start rescue",
  in_progress: "Mark rescued",
  rescued: "Close case",
};

function shortId(id: string): string {
  return `PS-${id.slice(0, 6).toUpperCase()}`;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

function AdminDashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState<RescueRequest[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [ngos, setNgos] = useState<Ngo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [assigningTo, setAssigningTo] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<RescueStatus | "all">("all");
  const [animalFilter, setAnimalFilter] = useState<string>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setActionError(null);
    setActionSuccess(null);

    const [reportsResult, volunteersResult, ngosResult] = await Promise.all([
      supabase
        .from("rescue_requests")
        .select("id, animal_type, condition, description, location, image_url, status, priority, created_at, reporter_id, assigned_volunteer_id, latitude, longitude, profiles!rescue_requests_reporter_id_fkey(full_name, email), volunteers!rescue_requests_assigned_volunteer_id_fkey(profile_id, profiles!volunteers_profile_id_fkey(full_name))")
        .order("created_at", { ascending: false }),
      supabase
        .from("volunteers")
        .select("id, profile_id, availability, profiles!volunteers_profile_id_fkey(full_name, email)")
        .order("created_at", { ascending: false }),
      supabase
        .from("ngos")
        .select("id, name, address, contact")
        .order("name", { ascending: true }),
    ]);

    setLoading(false);

    if (reportsResult.error || volunteersResult.error || ngosResult.error) {
      setLoadError("Could not load dashboard data. Please try again.");
      return;
    }

    setReports((reportsResult.data as unknown as RescueRequest[]) ?? []);
    setVolunteers((volunteersResult.data as unknown as Volunteer[]) ?? []);
    setNgos((ngosResult.data as Ngo[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const total = reports.length;
    const byStatus: Record<RescueStatus, number> = { open: 0, assigned: 0, in_progress: 0, rescued: 0, closed: 0 };
    for (const r of reports) byStatus[r.status]++;
    const activeVolunteers = volunteers.filter((v) => v.availability).length;
    return { total, byStatus, activeVolunteers, totalVolunteers: volunteers.length, totalNgos: ngos.length };
  }, [reports, volunteers, ngos]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (animalFilter !== "all" && r.animal_type !== animalFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack = `${r.animal_type} ${r.condition} ${r.description} ${r.location ?? ""} ${r.reporter_profile?.full_name ?? ""} ${shortId(r.id)}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [reports, statusFilter, animalFilter, searchQuery]);

  const mapMarkers: MapMarker[] = useMemo(() => {
    return filteredReports
      .filter((r) => r.latitude != null && r.longitude != null)
      .map((r) => ({
        id: r.id,
        lat: r.latitude!,
        lng: r.longitude!,
        title: r.animal_type,
        subtitle: r.location ?? undefined,
        status: r.status,
        image_url: r.image_url,
      }));
  }, [filteredReports]);

  async function handleAssign(requestId: string, volunteerProfileId: string) {
    if (!volunteerProfileId) return;
    setAssigningTo(requestId);
    setActionError(null);
    setActionSuccess(null);
    const { error: assignError } = await supabase.rpc("assign_volunteer_to_request", {
      _request_id: requestId,
      _volunteer_profile_id: volunteerProfileId,
    });
    setAssigningTo(null);
    if (assignError) {
      setActionError(assignError.message.includes("not registered") ? "That person is not a volunteer." : "Could not assign volunteer. Please try again.");
      return;
    }
    setActionSuccess("Volunteer assigned successfully.");
    load();
  }

  async function handleStatusUpdate(requestId: string, currentStatus: RescueStatus) {
    const newStatus = nextStage[currentStatus];
    if (!newStatus) return;
    setUpdatingStatus(requestId);
    setActionError(null);
    setActionSuccess(null);
    const { error: updateError } = await supabase.rpc("update_rescue_status", {
      _request_id: requestId,
      _new_status: newStatus,
    });
    setUpdatingStatus(null);
    if (updateError) {
      setActionError("Could not update rescue status. Please try again.");
      return;
    }
    setActionSuccess(`Rescue updated: ${statusLabel[newStatus]}.`);
    load();
  }

  const adminName = (user?.user_metadata as { full_name?: string } | null)?.full_name?.split(" ")[0] || "Coordinator";

  return (
    <DashboardFrame active="admin" eyebrow="Network coordination" title="Network overview" subtitle="A live snapshot of reports, volunteers, and rescue response across the network.">
      {actionError && <div role="alert" className="mb-5 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{actionError}</div>}
      {actionSuccess && <div role="status" aria-live="polite" className="mb-5 rounded-md border border-paw-line bg-paw-sage/40 px-4 py-3 text-sm font-medium text-primary">{actionSuccess}</div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label="Total reports" value={loading ? "—" : String(stats.total).padStart(2, "0")} note={`${stats.byStatus.open} awaiting assignment`} icon={ClipboardList} tone="orange" />
        <MetricTile label="Active volunteers" value={loading ? "—" : String(stats.activeVolunteers).padStart(2, "0")} note={`${stats.totalVolunteers} total registered`} icon={Users} />
        <MetricTile label="Partner groups" value={loading ? "—" : String(stats.totalNgos).padStart(2, "0")} note="Rescue organizations" icon={HeartHandshake} />
        <MetricTile label="Animals rescued" value={loading ? "—" : String(stats.byStatus.rescued + stats.byStatus.closed).padStart(2, "0")} note={`${stats.byStatus.in_progress} in progress`} icon={ShieldCheck} />
      </div>
      <div className="mt-8 grid gap-7 xl:grid-cols-[1.35fr_0.65fr]">
        <section>
          {mapMarkers.length > 0 && (
            <div className="mb-5 h-[280px] overflow-hidden rounded-lg border border-paw-line sm:h-[360px]">
              <RescueMap markers={mapMarkers} />
            </div>
          )}
          <SectionHeading title="Recent animal reports" action={
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search reports..." className="h-9 w-48 pl-8 text-sm" />
              </div>
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as RescueStatus | "all")}>
                <SelectTrigger className="h-9 w-40 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{statusFilterOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={animalFilter} onValueChange={setAnimalFilter}>
                <SelectTrigger className="h-9 w-36 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All animals</SelectItem>
                  {animalTypeOptions.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" className="h-9 w-9 border-paw-line" onClick={load} disabled={loading} aria-label="Refresh"><RotateCw className={loading ? "size-4 animate-spin" : "size-4"} /></Button>
            </div>
          } />
          {loadError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center">
              <p className="text-sm font-medium text-destructive">{loadError}</p>
              <Button variant="outline" size="sm" className="mt-4 border-destructive/30" onClick={load}><RotateCw className="size-4" />Retry</Button>
            </div>
          ) : loading ? (
            <div className="rounded-lg border border-paw-line bg-card p-6 text-sm text-muted-foreground">Loading reports...</div>
          ) : filteredReports.length > 0 ? (
            <div className="overflow-hidden rounded-lg border border-paw-line bg-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead className="bg-paw-cream text-xs font-bold text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3">Report</th>
                      <th className="px-4 py-3">Reporter</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Urgency</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3">Assign volunteer</th>
                      <th className="px-4 py-3">Advance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-paw-line">
                    {filteredReports.map((item) => {
                      const stage = nextStage[item.status];
                      const action = stageAction[item.status];
                      const currentVolunteerId = item.assigned_volunteer_profile?.profile_id ?? "";
                      return (
                        <tr key={item.id}>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {item.image_url ? (
                                <img src={item.image_url} alt={`Photo of ${item.animal_type}`} className="size-10 shrink-0 rounded-md object-cover" />
                              ) : (
                                <div className="grid size-10 shrink-0 place-items-center rounded-md bg-paw-cream text-primary"><PawPrint className="size-4" /></div>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold">{item.animal_type}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground">{shortId(item.id)} · {timeAgo(item.created_at)}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground">{item.condition}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-xs text-muted-foreground">
                            <p className="font-medium text-foreground">{item.reporter_profile?.full_name ?? "Unknown"}</p>
                            <p className="mt-0.5">{item.reporter_profile?.email ?? ""}</p>
                          </td>
                          <td className="px-4 py-4 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{item.location || "No location"}</span></td>
                          <td className="px-4 py-4"><UrgencyTag urgency={priorityToUrgency[item.priority]} /></td>
                          <td className="px-4 py-4"><span className="text-xs font-semibold text-primary">{statusLabel[item.status]}</span></td>
                          <td className="px-5 py-4">
                            <Select value={currentVolunteerId || "__none__"} onValueChange={(v) => v !== "__none__" && handleAssign(item.id, v)} disabled={assigningTo === item.id || volunteers.length === 0}>
                              <SelectTrigger className="h-9 w-40 text-xs">
                                <SelectValue placeholder={assigningTo === item.id ? "Assigning..." : volunteers.length === 0 ? "No volunteers" : "Choose volunteer"} />
                              </SelectTrigger>
                              <SelectContent>
                                {volunteers.map((vol) => (
                                  <SelectItem key={vol.profile_id} value={vol.profile_id}>
                                    {vol.profile?.full_name ?? "Unknown"}{vol.availability ? " · Available" : " · Paused"}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-4 py-4">
                            {stage && action ? (
                              <Button size="sm" variant="outline" disabled={updatingStatus === item.id || !item.assigned_volunteer_id} onClick={() => handleStatusUpdate(item.id, item.status)} className="border-paw-line">
                                {updatingStatus === item.id ? "..." : action}
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary"><Check className="size-3.5" />Done</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-paw-line bg-card p-8 text-center text-sm text-muted-foreground">
              {reports.length === 0 ? "No rescue reports yet." : "No reports match your filters."}
            </div>
          )}
        </section>
        <aside className="space-y-6">
          <section>
            <SectionHeading title="Status breakdown" />
            <div className="rounded-lg border border-paw-line bg-card p-5">
              <div className="space-y-3">
                {(Object.keys(statusLabel) as RescueStatus[]).map((s) => (
                  <div key={s}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-semibold">{statusLabel[s]}</span>
                      <span className="text-muted-foreground">{stats.byStatus[s]}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${stats.total > 0 ? (stats.byStatus[s] / stats.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section>
            <SectionHeading title="Registered volunteers" action={<span className="text-xs font-semibold text-muted-foreground">{volunteers.length} total</span>} />
            {volunteers.length > 0 ? (
              <div className="divide-y divide-paw-line rounded-lg border border-paw-line bg-card">
                {volunteers.slice(0, 8).map((vol) => (
                  <div key={vol.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{vol.profile?.full_name ?? "Unknown"}</p>
                      <p className="truncate text-xs text-muted-foreground">{vol.profile?.email ?? ""}</p>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${vol.availability ? "bg-paw-sage/55 text-primary" : "bg-muted text-muted-foreground"}`}>
                      <span className={`size-2 rounded-full ${vol.availability ? "bg-primary" : "bg-muted-foreground"}`} />
                      {vol.availability ? "Available" : "Paused"}
                    </span>
                  </div>
                ))}
                {volunteers.length > 8 && <p className="px-5 py-3 text-center text-xs text-muted-foreground">+{volunteers.length - 8} more</p>}
              </div>
            ) : (
              <div className="rounded-lg border border-paw-line bg-card p-5 text-center text-sm text-muted-foreground">No volunteers registered yet.</div>
            )}
          </section>

          <section>
            <SectionHeading title="Partner groups" action={<span className="text-xs font-semibold text-muted-foreground">{ngos.length} total</span>} />
            {ngos.length > 0 ? (
              <div className="divide-y divide-paw-line rounded-lg border border-paw-line bg-card">
                {ngos.slice(0, 6).map((ngo) => (
                  <div key={ngo.id} className="px-5 py-3">
                    <p className="text-sm font-semibold">{ngo.name}</p>
                    {ngo.address && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{ngo.address}</p>}
                    {ngo.contact && <p className="mt-0.5 text-xs text-muted-foreground">{ngo.contact}</p>}
                  </div>
                ))}
                {ngos.length > 6 && <p className="px-5 py-3 text-center text-xs text-muted-foreground">+{ngos.length - 6} more</p>}
              </div>
            ) : (
              <div className="rounded-lg border border-paw-line bg-card p-5 text-center text-sm text-muted-foreground">No partner groups registered yet.</div>
            )}
          </section>

          <section className="rounded-lg bg-primary p-5 text-primary-foreground">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-primary-foreground/15"><PawPrint className="size-5" /></span>
              <div>
                <p className="text-xs font-medium text-primary-foreground/75">Coordinator</p>
                <p className="font-display text-xl font-semibold">{adminName}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-primary-foreground/80">You can assign volunteers, advance rescue status, and monitor the network from here.</p>
          </section>
        </aside>
      </div>
    </DashboardFrame>
  );
}
