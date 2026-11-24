import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, Heart, MapPin, PawPrint, Plus } from "lucide-react";

import { DashboardFrame, MetricTile, SectionHeading, UrgencyTag } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { rescueCases } from "@/lib/pawsos-data";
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

function UserDashboard() {
  return (
    <DashboardFrame active="overview" eyebrow="Your neighborhood" title="Good morning, Aarav" subtitle="Here’s what’s happening around Indiranagar today.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label="Reports made" value="08" note="2 this month" icon={PawPrint} />
        <MetricTile label="Animals helped" value="06" note="Thanks to your reports" icon={Heart} />
        <MetricTile label="Active rescues" value="01" note="Updates arriving" icon={Clock3} tone="orange" />
        <MetricTile label="Your impact" value="12 hrs" note="Saved by early reporting" icon={Check} />
      </div>
      <div className="mt-8 grid gap-7 xl:grid-cols-[1.35fr_0.8fr]">
        <section>
          <SectionHeading title="Your active report" action={<Link to="/tracking" className="inline-flex items-center gap-1 text-sm font-bold text-primary">All updates <ArrowRight className="size-4" /></Link>} />
          <article className="overflow-hidden rounded-lg border border-paw-line bg-card">
            <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="grid size-16 shrink-0 place-items-center rounded-md bg-paw-cream text-primary"><PawPrint className="size-7" /></div>
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{rescueCases[0]?.animal ?? "Street dog"}</h3><UrgencyTag urgency="Urgent" /></div><p className="mt-1 text-sm text-muted-foreground">Injured paw · Report PS-2048</p><p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />12th Main, Indiranagar · Reported 8 min ago</p></div>
              <span className="inline-flex items-center gap-2 rounded-full bg-paw-sage/55 px-3 py-1.5 text-xs font-bold text-primary"><span className="size-2 rounded-full bg-primary" />Rescuer assigned</span>
            </div>
            <div className="border-t border-paw-line bg-paw-cream px-5 py-4 sm:px-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold">Maya from Street Paws is on her way</p><p className="mt-1 text-xs text-muted-foreground">Estimated arrival: 12 minutes</p></div><Button asChild variant="outline" size="sm" className="w-fit border-paw-line bg-card"><Link to="/tracking">Track rescue <ArrowRight /></Link></Button></div></div>
          </article>
          <section className="mt-8">
            <SectionHeading title="Recent reports" action={<Button asChild variant="ghost" size="sm"><Link to="/tracking">See all <ArrowRight /></Link></Button>} />
            <div className="divide-y divide-paw-line rounded-lg border border-paw-line bg-card px-5">
              {rescueCases.slice(1).map((item) => <div key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><span className="font-semibold">{item.animal}</span><UrgencyTag urgency={item.urgency} /></div><p className="mt-1 text-xs text-muted-foreground">{item.id} · {item.location}</p></div><span className="text-xs font-semibold text-primary">{item.status}</span></div>)}
            </div>
          </section>
        </section>
        <aside className="space-y-7">
          <section><SectionHeading title="Your next step" /><div className="rounded-lg bg-primary p-5 text-primary-foreground sm:p-6"><div className="flex size-10 items-center justify-center rounded-full bg-primary-foreground/15"><Heart className="size-5" /></div><h3 className="mt-4 text-xl font-semibold">A few minutes can help</h3><p className="mt-2 text-sm leading-6 text-primary-foreground/80">There are 3 nearby calls waiting for an extra pair of hands.</p><Link to="/volunteer" className="mt-5 inline-flex items-center gap-2 text-sm font-bold">Explore local rescues <ArrowRight className="size-4" /></Link></div></section>
          <section><SectionHeading title="This month" /><div className="rounded-lg border border-paw-line bg-card p-5"><div className="flex items-end justify-between"><div><p className="font-display text-4xl font-semibold">3</p><p className="mt-1 text-xs text-muted-foreground">animals reached safely</p></div><span className="rounded-full bg-paw-sage/55 px-2.5 py-1 text-xs font-bold text-primary">+1 this week</span></div><div className="mt-5 flex h-14 items-end gap-2" aria-label="Weekly impact chart">{[35, 54, 40, 67, 48, 88, 66].map((height, index) => <span key={index} className={`flex-1 rounded-t-sm ${index === 5 ? "bg-accent" : "bg-paw-sage"}`} style={{ height: `${height}%` }} />)}</div><div className="mt-2 flex justify-between text-[10px] text-muted-foreground"><span>Mon</span><span>Sun</span></div></div></section>
          <Button asChild variant="outline" className="w-full justify-between border-paw-line bg-card"><Link to="/report"><span className="inline-flex items-center gap-2"><Plus />Make another report</span><ArrowRight /></Link></Button>
        </aside>
      </div>
    </DashboardFrame>
  );
}