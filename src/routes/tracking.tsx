import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, HeartHandshake, LogIn, MapPin, Navigation, PawPrint, RotateCw, ShieldCheck } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { RescueMap } from "@/components/rescue-map";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/tracking")({
  validateSearch: (search: Record<string, unknown>) => ({
    id: typeof search.id === "string" && search.id ? search.id : undefined,
  }),
  head: () => ({ meta: [
    { title: "Rescue tracking | PawSOS" },
    { name: "description", content: "Follow a street animal rescue from the first report through arrival and care." },
    { property: "og:title", content: "Follow a rescue | PawSOS" },
    { property: "og:description", content: "See local rescue activity and the latest updates from responders." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: TrackingPage,
});

type RescueStatus = "open" | "assigned" | "in_progress" | "rescued" | "closed";

type TrackedRequest = {
  id: string;
  animal_type: string;
  condition: string;
  description: string;
  location: string | null;
  image_url: string | null;
  status: RescueStatus;
  priority: "low" | "normal" | "high" | "urgent";
  created_at: string;
  latitude: number | null;
  longitude: number | null;
  reporter_profile: { full_name: string } | null;
  assigned_volunteer_profile: { profile_id: string; profiles: { full_name: string } | null } | null;
};

type HistoryEvent = {
  id: string;
  completion_notes: string | null;
  completed_at: string;
  volunteer_name: string | null;
};

type ReportSummary = {
  id: string;
  animal_type: string;
  status: RescueStatus;
  location: string | null;
  created_at: string;
};

const statusLabel: Record<RescueStatus, string> = {
  open: "Looking for a volunteer",
  assigned: "Rescuer assigned",
  in_progress: "Rescue in progress",
  rescued: "Animal rescued",
  closed: "Case closed",
};

const statusColors: Record<RescueStatus, string> = {
  open: "bg-paw-orange-soft text-accent-foreground",
  assigned: "bg-paw-cream text-foreground",
  in_progress: "bg-paw-cream text-foreground",
  rescued: "bg-paw-sage/55 text-primary",
  closed: "bg-paw-sage/55 text-primary",
};

function shortId(id: string): string {
  return `PS-${id.slice(0, 6).toUpperCase()}`;
}

function formatTime(isoDate: string): string {
  return new Date(isoDate).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function TrackingPage() {
  const { id } = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [request, setRequest] = useState<TrackedRequest | null>(null);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [myReports, setMyReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const loadReport = useCallback(async (reportId: string) => {
    setLoading(true);
    setError(null);
    setNotFound(false);

    const { data: requestData, error: requestError } = await supabase
      .from("rescue_requests")
      .select("id, animal_type, condition, description, location, image_url, status, priority, created_at, latitude, longitude, profiles!rescue_requests_reporter_id_fkey(full_name), volunteers!rescue_requests_assigned_volunteer_id_fkey(profile_id, profiles!volunteers_profile_id_fkey(full_name))")
      .eq("id", reportId)
      .maybeSingle();

    // Database RLS returns no row when the signed-in user isn't allowed to
    // see this report, which surfaces as the same not-found state.
    if (requestError) {
      setError("Could not load this report. Please try again.");
      setLoading(false);
      return;
    }
    if (!requestData) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    const report = requestData as unknown as TrackedRequest;
    setRequest(report);

    const { data: historyData, error: historyError } = await supabase
      .from("rescue_history")
      .select("id, completion_notes, completed_at, volunteers!rescue_history_volunteer_id_fkey(profiles!volunteers_profile_id_fkey(full_name))")
      .eq("rescue_request_id", reportId)
      .order("completed_at", { ascending: true });

    if (historyError) {
      setError("Could not load the rescue timeline. Please try again.");
    } else {
      setHistory(
        ((historyData as unknown as (Omit<HistoryEvent, "volunteer_name"> & { volunteers?: { profiles?: { full_name?: string } | null } | null })[]) ?? [])
          .map((row) => ({
            id: row.id,
            completion_notes: row.completion_notes,
            completed_at: row.completed_at,
            volunteer_name: row.volunteers?.profiles?.full_name ?? null,
          })),
      );
    }
    setLoading(false);
  }, []);

  const loadReportPicker = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setRequest(null);
    setHistory([]);

    const { data, error: listError } = await supabase
      .from("rescue_requests")
      .select("id, animal_type, status, location, created_at")
      .order("created_at", { ascending: false })
      .limit(20);

    setLoading(false);
    if (listError) {
      setError("Could not load your reports. Please try again.");
      return;
    }
    setMyReports((data as ReportSummary[]) ?? []);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    if (id) {
      loadReport(id);
    } else {
      loadReportPicker();
    }
  }, [authLoading, user, id, loadReport, loadReportPicker]);

  const timeline = useMemo(() => {
    if (!request) return [];
    const events: { title: string; detail: string; time: string; complete: boolean }[] = [
      { title: "Report received", detail: `${request.animal_type} · ${request.condition}`, time: formatTime(request.created_at), complete: true },
    ];
    for (const event of history) {
      events.push({
        title: event.volunteer_name ? `Update from ${event.volunteer_name}` : "Rescue update",
        detail: event.completion_notes || statusLabel[request.status],
        time: formatTime(event.completed_at),
        complete: true,
      });
    }
    if (request.status !== "closed") {
      events.push({
        title: statusLabel[request.status],
        detail: request.status === "open" ? "Waiting for a volunteer to accept." : "Updates will appear here as help arrives.",
        time: "In progress",
        complete: false,
      });
    }
    return events;
  }, [request, history]);

  const mapMarker = useMemo(() => {
    if (!request || request.latitude == null || request.longitude == null) return [];
    return [{
      id: request.id,
      lat: request.latitude,
      lng: request.longitude,
      title: request.animal_type,
      subtitle: request.location ?? undefined,
      status: request.status,
      image_url: request.image_url,
    }];
  }, [request]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <PublicHeader />
        <main className="mx-auto max-w-7xl px-5 py-16 md:px-8"><p className="text-center text-sm text-muted-foreground">Loading...</p></main>
        <PublicFooter />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <PublicHeader />
        <main className="mx-auto max-w-md px-5 py-20 text-center md:px-8">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-paw-cream text-primary"><LogIn className="size-6" /></span>
          <h1 className="mt-5 text-3xl font-semibold">Sign in to track a rescue</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Rescue updates are private to the reporter, the assigned volunteer, and coordinators. Sign in to follow a rescue you reported or joined.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild><Link to="/login" search={{ redirect: "/tracking" }}>Sign in</Link></Button>
            <Button asChild variant="outline" className="border-paw-line"><Link to="/signup">Create an account</Link></Button>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-normal text-primary">Rescue tracking</p>
            <h1 className="mt-2 text-4xl font-semibold">{request ? `Rescue ${shortId(request.id)}` : "Follow the care."}</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Live status and history for a rescue in your network.</p>
          </div>
          {request && (
            <Button variant="outline" className="w-fit border-paw-line" onClick={() => navigate({ to: "/tracking" })}><RotateCw /> Track another report</Button>
          )}
        </div>

        {error && (
          <div className="mt-8 rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button variant="outline" size="sm" className="mt-4 border-destructive/30" onClick={() => (id ? loadReport(id) : loadReportPicker())}><RotateCw className="size-4" />Retry</Button>
          </div>
        )}

        {loading && (
          <div className="mt-8 rounded-lg border border-paw-line bg-card p-6 text-sm text-muted-foreground">Loading rescue updates...</div>
        )}

        {notFound && !loading && (
          <div className="mt-8 rounded-lg border border-paw-line bg-card p-8 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-paw-cream text-primary"><PawPrint className="size-5" /></span>
            <h2 className="mt-4 text-xl font-semibold">Report not found</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">This report doesn't exist, or your account doesn't have access to it. Only the reporter, the assigned volunteer, and coordinators can view a rescue.</p>
            <Button variant="outline" size="sm" className="mt-5 border-paw-line" onClick={() => navigate({ to: "/tracking" })}>See your reports</Button>
          </div>
        )}

        {!loading && !error && !notFound && !request && (
          myReports.length > 0 ? (
            <section className="mt-8">
              <h2 className="mb-4 text-xl font-semibold">Choose a rescue to follow</h2>
              <div className="space-y-3">
                {myReports.map((item) => (
                  <article key={item.id} className="flex flex-col gap-3 rounded-lg border border-paw-line bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{item.animal_type}</h3>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusColors[item.status]}`}>{statusLabel[item.status]}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{shortId(item.id)} · {item.location || "No location"} · {formatTime(item.created_at)}</p>
                    </div>
                    <Button size="sm" onClick={() => navigate({ to: "/tracking", search: { id: item.id } })}>Track rescue</Button>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <div className="mt-8 rounded-lg border border-paw-line bg-card p-8 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-paw-cream text-primary"><PawPrint className="size-5" /></span>
              <h2 className="mt-4 text-xl font-semibold">No rescues to follow yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">When you report an animal in need, its rescue journey will show up here.</p>
              <Button asChild size="sm" className="mt-5 bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/report">Report an animal</Link></Button>
            </div>
          )
        )}

        {!loading && !error && !notFound && request && (
          <div className="mt-8 grid gap-7 xl:grid-cols-[1.18fr_0.82fr]">
            <section className="space-y-6">
              {mapMarker.length > 0 ? (
                <div className="h-[300px] overflow-hidden rounded-lg border border-paw-line sm:h-[420px]">
                  <RescueMap markers={mapMarker} zoom={15} />
                </div>
              ) : (
                <div className="rounded-lg border border-paw-line bg-paw-cream p-6 text-center text-sm text-muted-foreground">No GPS coordinates were shared for this rescue. The text location is shown below.</div>
              )}
              <article className="flex flex-col gap-4 rounded-lg border border-paw-line bg-card p-5 sm:flex-row sm:items-center sm:p-6">
                {request.image_url ? (
                  <img src={request.image_url} alt={`Photo of the reported ${request.animal_type}`} className="h-32 w-full rounded-md object-cover sm:h-24 sm:w-36" />
                ) : (
                  <div className="grid h-32 w-full shrink-0 place-items-center rounded-md bg-paw-cream text-primary sm:h-24 sm:w-36"><PawPrint className="size-7" /></div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{request.animal_type}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusColors[request.status]}`}>{statusLabel[request.status]}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{request.condition} · Report {shortId(request.id)}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />{request.location || "Location not specified"}</p>
                </div>
                {request.latitude != null && request.longitude != null && (
                  <Button variant="outline" size="sm" className="w-fit border-paw-line" onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${request.latitude},${request.longitude}`, "_blank", "noopener,noreferrer")}>
                    <Navigation /> Directions
                  </Button>
                )}
              </article>
            </section>
            <aside className="space-y-6">
              <section className="rounded-lg border border-paw-line bg-card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-normal text-primary">Rescue {shortId(request.id)}</p>
                    <h2 className="mt-1 text-2xl font-semibold">{statusLabel[request.status]}</h2>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-primary"><HeartHandshake className="size-5" /></span>
                </div>
                {request.assigned_volunteer_profile ? (
                  <div className="mt-5 flex items-center gap-3 rounded-md bg-paw-cream p-3">
                    <span className="grid size-10 place-items-center rounded-full bg-card text-primary"><ShieldCheck className="size-5" /></span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{request.assigned_volunteer_profile.profiles?.full_name ?? "Volunteer"}</p>
                      <p className="text-xs text-muted-foreground">Assigned volunteer</p>
                    </div>
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary"><span className="size-2 rounded-full bg-primary" />Active</span>
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">A volunteer hasn't accepted this rescue yet. You'll see their details here as soon as someone does.</p>
                )}
              </section>
              <section className="rounded-lg border border-paw-line bg-card p-5 sm:p-6">
                <h2 className="text-lg font-semibold">Rescue timeline</h2>
                <div className="mt-5 space-y-0">
                  {timeline.map((step, index) => (
                    <div key={`${step.title}-${index}`} className="relative flex gap-3 pb-6 last:pb-0">
                      <span className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full ${step.complete ? "bg-primary text-primary-foreground" : "border-2 border-paw-line bg-card text-muted-foreground"}`}>
                        {step.complete ? <Check className="size-3.5" /> : <span className="size-2 rounded-full bg-paw-line" />}
                      </span>
                      {index < timeline.length - 1 && <span className={`absolute left-[13px] top-7 h-[calc(100%-12px)] w-px ${step.complete ? "bg-primary/50" : "bg-paw-line"}`} />}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold">{step.title}</p>
                          <span className="text-[11px] text-muted-foreground"><Clock3 className="mr-1 inline size-3" />{step.time}</span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              <div className="rounded-lg bg-paw-cream p-5">
                <p className="text-sm font-semibold">Keep following along</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Updates appear here as the rescue moves forward.</p>
                <Link to="/dashboard" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary">Go to my dashboard <ArrowRight className="size-4" /></Link>
              </div>
            </aside>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
