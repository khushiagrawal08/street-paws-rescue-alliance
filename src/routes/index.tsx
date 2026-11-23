import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowRight, HeartHandshake, MapPin, ShieldCheck } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { impactStats, rescueCases } from "@/lib/pawsos-data";
import rescueHero from "@/assets/pawsos-rescue-hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PawSOS — A faster way to help street animals" },
      { name: "description", content: "Report an animal in need and connect with nearby rescuers, volunteers, and animal welfare groups." },
      { property: "og:title", content: "PawSOS — A faster way to help street animals" },
      { property: "og:description", content: "One neighborhood network. More animals found, helped, and safe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <div className="overflow-hidden bg-background">
      <PublicHeader />
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-14 pt-12 md:px-8 md:pb-20 md:pt-16 lg:grid-cols-[0.93fr_1.07fr] lg:gap-14 lg:pt-20">
          <div className="animate-paw-rise">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-paw-line bg-card px-3.5 py-2 text-xs font-bold text-primary">
              <span className="size-2 rounded-full bg-paw-orange" /> A neighbor-powered rescue network
            </div>
            <h1 className="max-w-[650px] text-5xl font-semibold leading-[1.03] tracking-normal text-foreground sm:text-6xl lg:text-[4.35rem]">
              Every call for help <span className="text-primary">finds its way.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              One simple report brings nearby people, rescuers, and animal welfare groups together — right when an animal needs them.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 bg-accent px-6 text-accent-foreground shadow-none hover:bg-accent/90">
                <Link to="/report">Report an animal <ArrowRight /></Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 border-paw-line bg-card px-6">
                <Link to="/signup"><HeartHandshake /> Join as a volunteer</Link>
              </Button>
            </div>
            <div className="mt-10 flex items-center gap-4 border-t border-paw-line pt-6">
              <div className="flex -space-x-2" aria-label="PawSOS volunteers">
                {(["A", "S", "M", "R"] as const).map((person, index) => <span key={person} className={`grid size-9 place-items-center rounded-full border-2 border-background text-xs font-bold ${index % 2 === 0 ? "bg-paw-sage text-primary" : "bg-paw-orange-soft text-accent-foreground"}`}>{person}</span>)}
              </div>
              <p className="text-sm text-muted-foreground"><span className="font-bold text-foreground">1,200+ neighbors</span> are already showing up.</p>
            </div>
          </div>
          <div className="relative animate-paw-rise [animation-delay:100ms]">
            <div className="relative aspect-[1.12/1] overflow-hidden rounded-xl bg-paw-sage sm:aspect-[1.25/1]">
              <img src={rescueHero} alt="A PawSOS volunteer gently checking on a street dog" className="h-full w-full object-cover object-center" />
              <div className="paw-image-fade absolute inset-0" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 sm:bottom-7 sm:left-7 sm:right-7">
                <div className="max-w-[250px] text-primary-foreground"><p className="text-xs font-bold uppercase tracking-normal">Care, closer to home</p><p className="mt-1 font-display text-2xl font-semibold leading-tight">A little help can change everything.</p></div>
                <Link to="/tracking" aria-label="View active rescues" className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-primary transition-transform hover:translate-x-1"><ArrowDownRight className="size-5" /></Link>
              </div>
            </div>
            <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-lg border border-paw-line bg-card p-3.5 shadow-lg sm:-left-7 sm:bottom-8 sm:p-4">
              <span className="grid size-10 place-items-center rounded-full bg-paw-orange-soft text-accent-foreground"><MapPin className="size-5" /></span>
              <div><p className="text-xs font-semibold text-muted-foreground">Nearby right now</p><p className="mt-0.5 text-sm font-bold">3 rescues need a hand</p></div>
              <span className="ml-1 size-2 rounded-full bg-paw-orange" />
            </div>
          </div>
        </section>

        <section className="border-y border-paw-line bg-card">
          <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-paw-line px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 md:px-8">
            {impactStats.map((stat) => <div key={stat.label} className="flex items-center gap-4 py-5 sm:justify-center sm:py-7"><span className="font-display text-3xl font-semibold text-primary">{stat.value}</span><span className="max-w-24 text-xs leading-5 text-muted-foreground sm:text-sm">{stat.label}</span></div>)}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24">
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-normal text-primary">One connected response</p><h2 className="mt-2 max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">From the first sighting to a safer tomorrow.</h2></div>
            <Link to="/about" className="inline-flex items-center gap-2 text-sm font-bold text-primary">How PawSOS works <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { icon: MapPin, number: "01", title: "Report what you see", text: "Share the animal’s location, condition, and a photo so the right people can act quickly." },
              { icon: HeartHandshake, number: "02", title: "Neighbors step in", text: "Nearby volunteers and trusted rescue groups receive the call and coordinate care." },
              { icon: ShieldCheck, number: "03", title: "Follow the rescue", text: "See who’s responding and stay updated as the animal moves toward safety." },
            ].map((step) => <article key={step.number} className="rounded-lg border border-paw-line bg-card p-6 sm:p-7"><div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-md bg-paw-sage/55 text-primary"><step.icon className="size-5" /></span><span className="font-display text-3xl text-paw-line">{step.number}</span></div><h3 className="mt-6 text-xl font-semibold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p></article>)}
          </div>
        </section>

        <section className="border-y border-paw-line bg-paw-cream">
          <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
            <div className="mb-8 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-normal text-primary">Around your neighborhood</p><h2 className="mt-2 text-3xl font-semibold">Calls for care</h2></div><Link to="/tracking" className="hidden items-center gap-2 text-sm font-bold text-primary sm:inline-flex">View rescue map <ArrowRight className="size-4" /></Link></div>
            <div className="grid gap-4 md:grid-cols-3">
              {rescueCases.map((item) => <article key={item.id} className="rounded-lg border border-paw-line bg-card p-5"><div className="flex items-center justify-between gap-3"><span className="text-xs font-bold text-muted-foreground">{item.id} · {item.time}</span><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${item.urgency === "Urgent" ? "bg-paw-orange-soft text-accent-foreground" : "bg-paw-cream text-foreground"}`}>{item.urgency}</span></div><h3 className="mt-4 text-lg font-semibold">{item.animal}</h3><p className="mt-1 text-sm text-muted-foreground">{item.kind}</p><p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><MapPin className="size-3.5" />{item.location}</p><div className="mt-5 border-t border-paw-line pt-4"><span className="inline-flex items-center gap-2 text-xs font-semibold text-primary"><span className="size-2 rounded-full bg-paw-orange" />{item.status}</span></div></article>)}
            </div>
            <Link to="/tracking" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-primary sm:hidden">View rescue map <ArrowRight className="size-4" /></Link>
          </div>
        </section>

        <section className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-16 md:flex-row md:items-center md:justify-between md:px-8 md:py-20">
          <div><p className="text-xs font-bold uppercase tracking-normal text-primary">The next rescue starts nearby</p><h2 className="mt-2 max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">You don’t need to be an expert to make a difference.</h2></div>
          <div className="flex flex-col gap-3 sm:flex-row"><Button asChild size="lg" className="bg-primary text-primary-foreground"><Link to="/signup">Join the network <ArrowRight /></Link></Button><Button asChild variant="outline" size="lg"><Link to="/report">Make a report</Link></Button></div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}