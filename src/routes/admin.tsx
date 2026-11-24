import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Check, ClipboardList, HeartHandshake, MapPin, PawPrint, ShieldCheck, Users } from "lucide-react";

import { DashboardFrame, MetricTile, SectionHeading, UrgencyTag } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { rescueCases } from "@/lib/pawsos-data";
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

function AdminDashboard() {
  const [assigned, setAssigned] = useState<string[]>(["PS-2048"]);
  return (
    <DashboardFrame active="admin" eyebrow="Network coordination" title="Network overview" subtitle="A live snapshot of reports, volunteers, and rescue response across the network.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label="Reports today" value="24" note="5 need assignment" icon={ClipboardList} tone="orange" />
        <MetricTile label="Active volunteers" value="186" note="Across 12 neighborhoods" icon={Users} />
        <MetricTile label="Partner groups" value="18" note="All active this week" icon={HeartHandshake} />
        <MetricTile label="Response rate" value="94%" note="Up 6% this month" icon={ShieldCheck} />
      </div>
      <div className="mt-8 grid gap-7 xl:grid-cols-[1.35fr_0.65fr]">
        <section>
          <SectionHeading title="Recent animal reports" action={<span className="text-xs font-semibold text-muted-foreground">Bengaluru region · Today</span>} />
          <div className="overflow-hidden rounded-lg border border-paw-line bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[690px] border-collapse text-left text-sm">
                <thead className="bg-paw-cream text-xs font-bold text-muted-foreground"><tr><th className="px-5 py-3">Report</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Urgency</th><th className="px-4 py-3">Status</th><th className="px-5 py-3">Action</th></tr></thead>
                <tbody className="divide-y divide-paw-line">{rescueCases.map((item) => {
                  const isAssigned = assigned.includes(item.id);
                  return <tr key={item.id}><td className="px-5 py-4"><p className="font-semibold">{item.animal}</p><p className="mt-1 text-xs text-muted-foreground">{item.id} · {item.time}</p></td><td className="px-4 py-4 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{item.location}</span></td><td className="px-4 py-4"><UrgencyTag urgency={item.urgency} /></td><td className="px-4 py-4"><span className="text-xs font-semibold text-primary">{isAssigned ? "Assigned" : "Awaiting assignment"}</span></td><td className="px-5 py-4"><Button size="sm" variant={isAssigned ? "secondary" : "outline"} disabled={isAssigned} onClick={() => setAssigned((current) => [...current, item.id])}>{isAssigned ? <><Check /> Assigned</> : "Assign team"}</Button></td></tr>;
                })}</tbody>
              </table>
            </div>
          </div>
        </section>
        <aside className="space-y-6">
          <section><SectionHeading title="Response overview" /><div className="rounded-lg border border-paw-line bg-card p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-muted-foreground">Average first response</p><p className="mt-2 font-display text-4xl font-semibold">18 <span className="font-sans text-sm font-semibold text-muted-foreground">min</span></p></div><span className="grid size-10 place-items-center rounded-md bg-paw-sage/55 text-primary"><ArrowUpRight className="size-5" /></span></div><div className="mt-5 space-y-3">{[{ name: "Indiranagar", width: "w-[84%]", value: "84%" }, { name: "Koramangala", width: "w-[72%]", value: "72%" }, { name: "Ulsoor", width: "w-[61%]", value: "61%" }].map((area) => <div key={area.name}><div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{area.name}</span><span className="text-muted-foreground">{area.value}</span></div><div className="h-1.5 rounded-full bg-muted"><div className={`h-full rounded-full bg-primary ${area.width}`} /></div></div>)}</div></div></section>
          <section className="rounded-lg bg-primary p-5 text-primary-foreground"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-primary-foreground/15"><PawPrint className="size-5" /></span><div><p className="text-xs font-medium text-primary-foreground/75">Network impact</p><p className="font-display text-2xl font-semibold">2,480+ lives touched</p></div></div><p className="mt-4 text-sm leading-6 text-primary-foreground/80">Thanks to every neighbor, volunteer, and rescue partner who answered the call.</p></section>
        </aside>
      </div>
    </DashboardFrame>
  );
}