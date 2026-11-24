import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, HeartHandshake, MapPin, Navigation, PawPrint, Users } from "lucide-react";

import { DashboardFrame, MetricTile, SectionHeading, UrgencyTag } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { rescueCases } from "@/lib/pawsos-data";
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

function VolunteerDashboard() {
  const [joined, setJoined] = useState<string[]>([]);
  return (
    <DashboardFrame active="volunteer" eyebrow="Volunteer workspace" title="Good help is close by" subtitle="Three animals in your area could use a helping hand today.">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricTile label="Open nearby calls" value="03" note="Within 5 km of you" icon={PawPrint} tone="orange" />
        <MetricTile label="Rescues joined" value="14" note="Your volunteer record" icon={HeartHandshake} />
        <MetricTile label="People active nearby" value="08" note="Volunteers on the map" icon={Users} />
      </div>
      <div className="mt-8 grid gap-8 xl:grid-cols-[1.3fr_0.7fr]">
        <section>
          <SectionHeading title="Calls near you" action={<span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><MapPin className="size-3.5" /> Indiranagar, Bengaluru</span>} />
          <div className="space-y-3">
            {rescueCases.map((item, index) => {
              const hasJoined = joined.includes(item.id);
              return <article key={item.id} className="rounded-lg border border-paw-line bg-card p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className={`grid size-12 shrink-0 place-items-center rounded-md ${index === 0 ? "bg-paw-orange-soft text-accent-foreground" : "bg-paw-sage/55 text-primary"}`}><PawPrint className="size-5" /></div>
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{item.animal}</h3><UrgencyTag urgency={item.urgency} /></div><p className="mt-1 text-sm text-muted-foreground">{item.kind}</p><p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />{item.location}<span className="px-1">·</span><Clock3 className="size-3.5" />{item.time}</p><p className="mt-3 text-xs font-semibold text-primary">{item.status}</p></div>
                  <Button size="sm" variant={hasJoined ? "secondary" : "default"} disabled={hasJoined} onClick={() => setJoined((current) => [...current, item.id])} className="shrink-0">{hasJoined ? <><Check /> You’re responding</> : <><HeartHandshake /> Join rescue</>}</Button>
                </div>
              </article>;
            })}
          </div>
        </section>
        <aside className="space-y-5">
          <section className="rounded-lg border border-paw-line bg-card p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-normal text-primary">Volunteer status</p><h2 className="mt-1 text-xl font-semibold">You’re available</h2></div><span className="size-3 rounded-full bg-primary ring-4 ring-paw-sage/55" /></div><p className="mt-3 text-sm leading-6 text-muted-foreground">Your profile is visible to coordinators looking for nearby support.</p><Button variant="outline" className="mt-5 w-full border-paw-line" onClick={(event) => { const target = event.currentTarget; target.textContent = target.textContent === "Pause availability" ? "Resume availability" : "Pause availability"; }}>Pause availability</Button></section>
          <section className="rounded-lg bg-paw-cream p-5 sm:p-6"><div className="flex size-10 items-center justify-center rounded-full bg-card text-primary"><Navigation className="size-5" /></div><h2 className="mt-4 text-xl font-semibold">A little closer</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Two calls need transport help today. A safe ride can make all the difference.</p><Link to="/tracking" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Open rescue map <ArrowRight className="size-4" /></Link></section>
          <section className="rounded-lg border border-paw-line bg-card p-5"><p className="text-xs font-bold uppercase tracking-normal text-primary">This month</p><p className="mt-2 font-display text-4xl font-semibold">6.5 <span className="font-sans text-sm font-semibold text-muted-foreground">hours given</span></p><div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full w-2/3 rounded-full bg-accent" /></div><p className="mt-2 text-xs text-muted-foreground">You’re halfway to your 10-hour goal</p></section>
        </aside>
      </div>
    </DashboardFrame>
  );
}