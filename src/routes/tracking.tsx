import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, HeartHandshake, MapPin, Navigation, PawPrint, Phone, ShieldCheck } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import rescueHero from "@/assets/pawsos-rescue-hero.jpg";

export const Route = createFileRoute("/tracking")({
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

function TrackingPage() {
  const steps = [
    { title: "Report received", detail: "A neighbor shared the location", time: "10:42 AM", complete: true },
    { title: "Rescuer assigned", detail: "Maya · Street Paws Network", time: "10:47 AM", complete: true },
    { title: "On the way", detail: "About 12 minutes away", time: "10:51 AM", complete: true },
    { title: "Animal safely reached", detail: "We’ll share an update here", time: "In progress", complete: false },
  ];
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-normal text-primary">Rescue network · Bengaluru</p><h1 className="mt-2 text-4xl font-semibold">Follow the care.</h1><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">See where help is headed and how the neighborhood is responding.</p></div><Button asChild variant="outline" className="w-fit border-paw-line"><Link to="/report"><PawPrint /> Report another animal</Link></Button></div>
        <div className="mt-8 grid gap-7 xl:grid-cols-[1.18fr_0.82fr]">
          <section className="space-y-6">
            <div className="rescue-map-grid relative min-h-[360px] overflow-hidden rounded-lg border border-paw-line bg-paw-cream sm:min-h-[470px]" aria-label="Map showing a PawSOS rescue near Indiranagar">
              <div className="map-road absolute left-[7%] top-[43%] h-4 w-[88%] -rotate-[11deg] rounded-full" />
              <div className="map-road absolute left-[42%] top-[9%] h-4 w-[84%] rotate-[59deg] rounded-full" />
              <div className="map-road absolute left-[14%] top-[73%] h-3 w-[72%] rotate-[4deg] rounded-full" />
              <div className="absolute left-[13%] top-[20%] rounded-md bg-card/90 px-3 py-2 text-xs font-bold text-muted-foreground">Indiranagar</div>
              <div className="absolute right-[13%] top-[28%] rounded-md bg-card/90 px-3 py-2 text-xs font-bold text-muted-foreground">12th Main</div>
              <div className="absolute bottom-[14%] left-[20%] rounded-md bg-card/90 px-3 py-2 text-xs font-bold text-muted-foreground">100 Feet Road</div>
              <div className="absolute left-[37%] top-[35%] grid size-14 place-items-center rounded-full border-[5px] border-card bg-accent text-accent-foreground shadow-md"><PawPrint className="size-5" /></div>
              <div className="absolute right-[24%] top-[47%] grid size-12 place-items-center rounded-full border-[4px] border-card bg-primary text-primary-foreground shadow-md"><Navigation className="size-4" /></div>
              <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-md border border-paw-line bg-card px-3 py-2 text-xs font-semibold"><span className="size-2 rounded-full bg-accent" /> Animal reported <span className="mx-1 text-paw-line">|</span><span className="size-2 rounded-full bg-primary" /> Rescuer</div>
            </div>
            <article className="flex flex-col gap-4 rounded-lg border border-paw-line bg-card p-5 sm:flex-row sm:items-center sm:p-6">
              <img src={rescueHero} alt="PawSOS volunteer caring for a street dog" className="h-32 w-full rounded-md object-cover sm:h-24 sm:w-36" />
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">Brown street dog</h2><span className="rounded-full bg-paw-orange-soft px-2.5 py-1 text-[11px] font-bold text-accent-foreground">Urgent</span></div><p className="mt-1 text-sm text-muted-foreground">Injured paw · Report PS-2048</p><p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" />12th Main, Indiranagar</p></div>
              <Button variant="outline" size="sm" className="w-fit border-paw-line"><Phone /> Contact responder</Button>
            </article>
          </section>
          <aside className="space-y-6">
            <section className="rounded-lg border border-paw-line bg-card p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-normal text-primary">Rescue PS-2048</p><h2 className="mt-1 text-2xl font-semibold">Help is on the way</h2></div><span className="grid size-10 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-primary"><HeartHandshake className="size-5" /></span></div><p className="mt-2 text-sm leading-6 text-muted-foreground">A nearby volunteer has accepted this rescue and is heading to the location.</p><div className="mt-5 flex items-center gap-3 rounded-md bg-paw-cream p-3"><span className="grid size-10 place-items-center rounded-full bg-card text-primary"><ShieldCheck className="size-5" /></span><div><p className="text-sm font-semibold">Maya R.</p><p className="text-xs text-muted-foreground">Street Paws volunteer · 4.9 rating</p></div><span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-primary"><span className="size-2 rounded-full bg-primary" />Active</span></div><div className="mt-5 flex items-center justify-between border-t border-paw-line pt-4"><span className="inline-flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-4" />Estimated arrival</span><span className="text-sm font-bold">12 minutes</span></div></section>
            <section className="rounded-lg border border-paw-line bg-card p-5 sm:p-6"><h2 className="text-lg font-semibold">Rescue timeline</h2><div className="mt-5 space-y-0">{steps.map((step, index) => <div key={step.title} className="relative flex gap-3 pb-6 last:pb-0"><span className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full ${step.complete ? "bg-primary text-primary-foreground" : "border-2 border-paw-line bg-card text-muted-foreground"}`}>{step.complete ? <Check className="size-3.5" /> : <span className="size-2 rounded-full bg-paw-line" />}</span>{index < steps.length - 1 && <span className={`absolute left-[13px] top-7 h-[calc(100%-12px)] w-px ${step.complete ? "bg-primary/50" : "bg-paw-line"}`} />}<div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{step.title}</p><span className="text-[11px] text-muted-foreground">{step.time}</span></div><p className="mt-1 text-xs leading-5 text-muted-foreground">{step.detail}</p></div></div>)}</div></section>
            <div className="rounded-lg bg-paw-cream p-5"><p className="text-sm font-semibold">Keep following along</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Updates are shown here as the volunteer reaches the animal.</p><Link to="/dashboard" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary">Go to my dashboard <ArrowRight className="size-4" /></Link></div>
          </aside>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}