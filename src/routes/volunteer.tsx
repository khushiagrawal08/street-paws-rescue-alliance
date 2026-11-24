import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, HeartHandshake, MapPin, Navigation, PawPrint, RotateCw, Users } from "lucide-react";

import { DashboardFrame, MetricTile, SectionHeading, UrgencyTag } from "@/components/pawsos";
import { RescueMap, type MapMarker } from "@/components/rescue-map";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/volunteer")({
  beforeLoad: requireAuth({ roles: ["volunteer", "admin"] }),
  head: () => ({ meta: [
    { title: "Volunteer board | PawSOS" },
    { name: "description", content: "Find nearby animal rescue calls and coordinate with local PawSOS volunteers." },
    { property: "og:title", content: "Volunteer rescue board | PawSOS" },
    { property: "og:description", content: "Help a nearby animal by joining a local rescue response." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: VolunteerDashboard,
});

type RescueRequest = {
  id: string;
  animal_type: string;
  condition: string;
  description: string;
  location: string | null;
  image_url: string | null;
  status: "open" | "assigned" | "in_progress" | "rescued" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  created_at: string;
  latitude: number | null;
  longitude: number | null;
};

const priorityToUrgency: Record<RescueRequest["priority"], "Urgent" | "Needs help" | "Safe"> = {
  urgent: "Urgent",
  high: "Urgent",
  normal: "Needs help",
  low: "Safe",
};

const statusLabel: Record<RescueRequest["status"], string> = {
  open: "Looking for a volunteer",
  assigned: "Rescuer assigned",
  in_progress: "Rescue in progress",
  rescued: "Animal rescued",
  closed: "Case closed",
};

const nextStage: Partial<Record<RescueRequest["status"], RescueRequest["status"]>> = {
  assigned: "in_progress",
  in_progress: "rescued",
  rescued: "closed",
};

const stageAction: Partial<Record<RescueRequest["status"], string>> = {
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

function VolunteerDashboard() {
  const { user } = useAuth();
  const [openRequests, setOpenRequests] = useState<RescueRequest[]>([]);
  const [myRequests, setMyRequests] = useState<RescueRequest[]>([]);
  const [availability, setAvailability] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    // Open calls: visible via the volunteer SELECT policy (status = 'open').
    const { data: openData, error: openError } = await supabase
      .from("rescue_requests")
      .select("id, animal_type, condition, description, location, image_url, status, priority, created_at, assigned_volunteer_id, latitude, longitude")
      .eq("status", "open")
      .order("created_at", { ascending: true });

    if (openError) {
      setError("Could not load rescue calls. Please refresh.");
      setLoading(false);
      return;
    }
    setOpenRequests((openData as RescueRequest[]) ?? []);

    // My assignments: filter client-side since the SELECT policy only shows
    // volunteers open requests or ones assigned to them.
    const { data: mineData, error: mineError } = await supabase
      .from("rescue_requests")
      .select("id, animal_type, condition, description, location, image_url, status, priority, created_at, assigned_volunteer_id, latitude, longitude, volunteers!rescue_requests_assigned_volunteer_id_fkey(profile_id)")
      .neq("status", "open")
      .order("created_at", { ascending: false });

    if (mineError) {
      setError("Could not load your assignments. Please refresh.");
      setLoading(false);
      return;
    }

    const mine = ((mineData as (RescueRequest & { volunteers?: { profile_id: string } })[]) ?? [])
      .filter((r) => r.volunteers?.profile_id === user.id);
    setMyRequests(mine);

    const { data: volRow } = await supabase
      .from("volunteers")
      .select("availability")
      .eq("profile_id", user.id)
      .maybeSingle();
    setAvailability(volRow?.availability ?? null);

    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleClaim(requestId: string) {
    setClaiming(requestId);
    setError(null);
    setSuccess(null);
    const { data, error: claimError } = await supabase.rpc("claim_rescue_request", {
      _request_id: requestId,
    });
    setClaiming(null);
    if (claimError) {
      setError("Could not accept this rescue. Please try again.");
      return;
    }
    if (data === false) {
      setSuccess(null);
      setError("Someone else accepted this rescue first.");
      load();
      return;
    }
    setSuccess("You've accepted this rescue. It's now in your assignments.");
    load();
  }

  async function handleStatusUpdate(requestId: string, currentStatus: RescueRequest["status"]) {
    const newStatus = nextStage[currentStatus];
    if (!newStatus) return;
    setUpdating(requestId);
    setError(null);
    setSuccess(null);
    const { error: updateError } = await supabase.rpc("update_rescue_status", {
      _request_id: requestId,
      _new_status: newStatus,
    });
    setUpdating(null);
    if (updateError) {
      setError("Could not update the rescue status. Please try again.");
      return;
    }
    setSuccess(`Rescue updated: ${statusLabel[newStatus]}.`);
    load();
  }

  async function handleToggleAvailability() {
    setToggling(true);
    setError(null);
    setSuccess(null);
    const newValue = !availability;

    if (availability === null) {
      const { data: insertData, error: insertError } = await supabase
        .from("volunteers")
        .insert({ profile_id: user!.id, availability: newValue })
        .select("availability")
        .maybeSingle();
      setToggling(false);
      if (insertError || !insertData) {
        setError("Could not update your availability. Please try again.");
        return;
      }
      setAvailability(insertData.availability);
    } else {
      const { data: updateData, error: updateError } = await supabase
        .from("volunteers")
        .update({ availability: newValue })
        .eq("profile_id", user!.id)
        .select("availability")
        .maybeSingle();
      setToggling(false);
      if (updateError || !updateData) {
        setError("Could not update your availability. Please try again.");
        return;
      }
      setAvailability(updateData.availability);
    }

    setSuccess(newValue ? "You are now marked as available." : "You are now marked as unavailable.");
  }

  return (
    <DashboardFrame active="volunteer" eyebrow="Volunteer workspace" title="Good help is close by" subtitle="Animals in your area could use a helping hand today.">
      {error && <div role="alert" className="mb-5 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</div>}
      {success && <div role="status" aria-live="polite" className="mb-5 rounded-md border border-paw-line bg-paw-sage/40 px-4 py-3 text-sm font-medium text-primary">{success}</div>}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricTile label="Open nearby calls" value={loading ? "—" : String(openRequests.length).padStart(2, "0")} note="Waiting for a volunteer" icon={PawPrint} tone="orange" />
        <MetricTile label="Rescues joined" value={loading ? "—" : String(myRequests.length).padStart(2, "0")} note="Your volunteer record" icon={HeartHandshake} />
        <MetricTile label="Your availability" value={availability === null ? "—" : availability ? "Available" : "Paused"} note="Visible to coordinators" icon={Users} />
      </div>
      <div className="mt-8 grid gap-8 xl:grid-cols-[1.3fr_0.7fr]">
        <section>
          <SectionHeading title="Calls near you" action={<span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><MapPin className="size-3.5" />Open rescue calls</span>} />
          {mapMarkers.length > 0 && (
            <div className="mb-5 h-[280px] overflow-hidden rounded-lg border border-paw-line sm:h-[340px]">
              <RescueMap markers={mapMarkers} />
            </div>
          )}
          {loading ? (
            <div className="rounded-lg border border-paw-line bg-card p-6 text-sm text-muted-foreground">Loading rescue calls...</div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center">
              <p className="text-sm font-medium text-destructive">{error}</p>
              <Button variant="outline" size="sm" className="mt-4 border-destructive/30" onClick={() => { setError(null); load(); }}><RotateCw className="size-4" />Retry</Button>
            </div>
          ) : openRequests.length > 0 ? (
            <div className="space-y-3">
              {openRequests.map((item) => (
                <article key={item.id} className="rounded-lg border border-paw-line bg-card p-5 sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    {item.image_url ? (
                      <img src={item.image_url} alt={`Photo of the reported ${item.animal_type}`} className="size-12 shrink-0 rounded-md object-cover" />
                    ) : (
                      <div className="grid size-12 shrink-0 place-items-center rounded-md bg-paw-orange-soft text-accent-foreground"><PawPrint className="size-5" /></div>
                    )}
                    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{item.animal_type}</h3><UrgencyTag urgency={priorityToUrgency[item.priority]} /></div><p className="mt-1 text-sm text-muted-foreground">{item.condition}</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p><p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />{item.location || "No location"}<span className="px-1">·</span><Clock3 className="size-3.5" />{timeAgo(item.created_at)}</p><p className="mt-3 text-xs font-semibold text-primary">{statusLabel[item.status]}</p></div>
                    <div className="flex shrink-0 flex-col gap-2">
                      <Button size="sm" disabled={claiming === item.id} onClick={() => handleClaim(item.id)}>{claiming === item.id ? "Accepting..." : <><HeartHandshake /> Join rescue</>}</Button>
                      {item.latitude != null && item.longitude != null && (
                        <Button size="sm" variant="outline" className="border-paw-line" onClick={() => openDirections(item.latitude!, item.longitude!)}><Navigation className="size-4" /> Directions</Button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-paw-line bg-card p-8 text-center text-sm text-muted-foreground">No open rescue calls right now. Check back soon.</div>
          )}

          {myRequests.length > 0 && (
            <section className="mt-8">
              <SectionHeading title="Your assignments" />
              <div className="space-y-3">
                {myRequests.map((item) => {
                  const stage = nextStage[item.status];
                  const action = stageAction[item.status];
                  return (
                    <article key={item.id} className="rounded-lg border border-paw-line bg-card p-5 sm:p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        {item.image_url ? (
                          <img src={item.image_url} alt={`Photo of the reported ${item.animal_type}`} className="size-12 shrink-0 rounded-md object-cover" />
                        ) : (
                          <div className="grid size-12 shrink-0 place-items-center rounded-md bg-paw-sage/55 text-primary"><PawPrint className="size-5" /></div>
                        )}
                        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{item.animal_type}</h3><UrgencyTag urgency={priorityToUrgency[item.priority]} /></div><p className="mt-1 text-sm text-muted-foreground">{item.condition}</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p><p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />{item.location || "No location"}<span className="px-1">·</span><Clock3 className="size-3.5" />{timeAgo(item.created_at)}</p><p className="mt-3 text-xs font-semibold text-primary">{statusLabel[item.status]}</p></div>
                        {stage && action ? (
                          <Button size="sm" disabled={updating === item.id} onClick={() => handleStatusUpdate(item.id, item.status)} className="shrink-0">{updating === item.id ? "Updating..." : action}</Button>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-paw-sage/55 px-3 py-1.5 text-xs font-bold text-primary"><Check />Completed</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </section>
        <aside className="space-y-5">
          <section className="rounded-lg border border-paw-line bg-card p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-normal text-primary">Volunteer status</p><h2 className="mt-1 text-xl font-semibold">{availability === null ? "Set your status" : availability ? "You're available" : "You're paused"}</h2></div><span className={`size-3 rounded-full ring-4 ${availability ? "bg-primary ring-paw-sage/55" : "bg-muted-foreground ring-muted"}`} /></div><p className="mt-3 text-sm leading-6 text-muted-foreground">Your profile is visible to coordinators looking for nearby support.</p><Button variant="outline" className="mt-5 w-full border-paw-line" disabled={toggling} onClick={handleToggleAvailability}>{toggling ? "Updating..." : availability === null ? "Become available" : availability ? "Pause availability" : "Resume availability"}</Button></section>
          <section className="rounded-lg bg-paw-cream p-5 sm:p-6"><div className="flex size-10 items-center justify-center rounded-full bg-card text-primary"><Navigation className="size-5" /></div><h2 className="mt-4 text-xl font-semibold">A little closer</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Some calls need transport help today. A safe ride can make all the difference.</p><Link to="/tracking" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Open rescue map <ArrowRight className="size-4" /></Link></section>
          <section className="rounded-lg border border-paw-line bg-card p-5"><p className="text-xs font-bold uppercase tracking-normal text-primary">This month</p><p className="mt-2 font-display text-4xl font-semibold">{myRequests.length} <span className="font-sans text-sm font-semibold text-muted-foreground">rescues joined</span></p><div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(myRequests.length * 20, 100)}%` }} /></div><p className="mt-2 text-xs text-muted-foreground">Every rescue makes the neighborhood safer.</p></section>
        </aside>
      </div>
    </DashboardFrame>
  );
}
