import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, Heart, MapPin, PawPrint, Plus, RotateCw } from "lucide-react";

import { DashboardFrame, MetricTile, SectionHeading, UrgencyTag } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: requireAuth(),
  head: () => ({ meta: [
    { title: "My dashboard | PawSOS" },
    { name: "description", content: "Follow your PawSOS reports and see how your neighborhood is helping animals." },
    { property: "og:title", content: "My PawSOS dashboard" },
    { property: "og:description", content: "Your reports, rescue updates, and neighborhood impact." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: UserDashboard,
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
};

const statusDisplay: Record<RescueRequest["status"], string> = {
  open: "Looking for a volunteer",
  assigned: "Rescuer assigned",
  in_progress: "Rescue in progress",
  rescued: "Animal rescued",
  closed: "Case closed",
};

const priorityToUrgency: Record<RescueRequest["priority"], "Urgent" | "Needs help" | "Safe"> = {
  urgent: "Urgent",
  high: "Urgent",
  normal: "Needs help",
  low: "Safe",
};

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

function shortId(id: string): string {
  return `PS-${id.slice(0, 6).toUpperCase()}`;
}

function UserDashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState<RescueRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from("rescue_requests")
      .select("id, animal_type, condition, description, location, image_url, status, priority, created_at")
      .eq("reporter_id", user.id)
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) {
      setLoadError("Could not load your reports. Please try again.");
      return;
    }
    setReports((data as RescueRequest[]) ?? []);
  }, [user]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const activeReport = reports.find((r) => r.status === "open" || r.status === "assigned" || r.status === "in_progress") ?? null;
  const recentReports = reports.filter((r) => r !== activeReport);
  const rescuedCount = reports.filter((r) => r.status === "rescued" || r.status === "closed").length;
  const activeCount = reports.filter((r) => r.status !== "closed" && r.status !== "rescued").length;

  const displayName = (user?.user_metadata as { full_name?: string } | null)?.full_name || user?.email?.split("@")[0] || "there";
  const greeting = `Good morning, ${displayName.split(" ")[0]}`;

  return (
    <DashboardFrame active="overview" eyebrow="Your neighborhood" title={greeting} subtitle="Here's what's happening with your reports.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label="Reports made" value={String(reports.length).padStart(2, "0")} note="All time" icon={PawPrint} />
        <MetricTile label="Animals helped" value={String(rescuedCount).padStart(2, "0")} note="Thanks to your reports" icon={Heart} />
        <MetricTile label="Active rescues" value={String(activeCount).padStart(2, "0")} note="Updates arriving" icon={Clock3} tone="orange" />
        <MetricTile label="Your impact" value="—" note="Keep reporting to build impact" icon={Check} />
      </div>
      <div className="mt-8 grid gap-7 xl:grid-cols-[1.35fr_0.8fr]">
        <section>
          <SectionHeading title="Your active report" action={<Link to="/tracking" className="inline-flex items-center gap-1 text-sm font-bold text-primary">All updates <ArrowRight className="size-4" /></Link>} />
          {loadError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center">
              <p className="text-sm font-medium text-destructive">{loadError}</p>
              <Button variant="outline" size="sm" className="mt-4 border-destructive/30" onClick={loadReports}><RotateCw className="size-4" />Retry</Button>
            </div>
          ) : loading ? (
            <div className="rounded-lg border border-paw-line bg-card p-6 text-sm text-muted-foreground">Loading your reports...</div>
          ) : activeReport ? (
            <article className="overflow-hidden rounded-lg border border-paw-line bg-card">
              <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="grid size-16 shrink-0 place-items-center rounded-md bg-paw-cream text-primary"><PawPrint className="size-7" /></div>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{activeReport.animal_type}</h3><UrgencyTag urgency={priorityToUrgency[activeReport.priority]} /></div><p className="mt-1 text-sm text-muted-foreground">{activeReport.condition} · Report {shortId(activeReport.id)}</p><p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />{activeReport.location || "Location not specified"} · Reported {timeAgo(activeReport.created_at)}</p></div>
                <span className="inline-flex items-center gap-2 rounded-full bg-paw-sage/55 px-3 py-1.5 text-xs font-bold text-primary"><span className="size-2 rounded-full bg-primary" />{statusDisplay[activeReport.status]}</span>
              </div>
            </article>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-paw-line bg-card p-8 text-center">
              <PawPrint className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No active reports right now.</p>
              <Button asChild size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/report"><Plus className="size-4" />Report an animal</Link></Button>
            </div>
          )}
          <section className="mt-8">
            <SectionHeading title="Recent reports" action={<Button asChild variant="ghost" size="sm"><Link to="/tracking">See all <ArrowRight /></Link></Button>} />
            {recentReports.length > 0 ? (
              <div className="divide-y divide-paw-line rounded-lg border border-paw-line bg-card px-5">
                {recentReports.map((item) => <div key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><span className="font-semibold">{item.animal_type}</span><UrgencyTag urgency={priorityToUrgency[item.priority]} /></div><p className="mt-1 text-xs text-muted-foreground">{shortId(item.id)} · {item.location || "No location"} · {timeAgo(item.created_at)}</p></div><span className="text-xs font-semibold text-primary">{statusDisplay[item.status]}</span></div>)}
              </div>
            ) : (
              <div className="rounded-lg border border-paw-line bg-card px-5 py-8 text-center text-sm text-muted-foreground">No recent reports yet.</div>
            )}
          </section>
        </section>
        <aside className="space-y-7">
          <section><SectionHeading title="Your next step" /><div className="rounded-lg bg-primary p-5 text-primary-foreground sm:p-6"><div className="flex size-10 items-center justify-center rounded-full bg-primary-foreground/15"><Heart className="size-5" /></div><h3 className="mt-4 text-xl font-semibold">A few minutes can help</h3><p className="mt-2 text-sm leading-6 text-primary-foreground/80">See if there are animals nearby waiting for someone to show up.</p><Link to="/volunteer" className="mt-5 inline-flex items-center gap-2 text-sm font-bold">Explore local rescues <ArrowRight className="size-4" /></Link></div></section>
          <section><SectionHeading title="This month" /><div className="rounded-lg border border-paw-line bg-card p-5"><div className="flex items-end justify-between"><div><p className="font-display text-4xl font-semibold">{rescuedCount}</p><p className="mt-1 text-xs text-muted-foreground">animals reached safely</p></div></div><div className="mt-5 flex h-14 items-end gap-2" aria-label="Weekly impact chart">{[35, 54, 40, 67, 48, 88, 66].map((height, index) => <span key={index} className={`flex-1 rounded-t-sm ${index === 5 ? "bg-accent" : "bg-paw-sage"}`} style={{ height: `${height}%` }} />)}</div><div className="mt-2 flex justify-between text-[10px] text-muted-foreground"><span>Mon</span><span>Sun</span></div></div></section>
          <Button asChild variant="outline" className="w-full justify-between border-paw-line bg-card"><Link to="/report"><span className="inline-flex items-center gap-2"><Plus />Make another report</span><ArrowRight /></Link></Button>
        </aside>
      </div>
    </DashboardFrame>
  );
}
