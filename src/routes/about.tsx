import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, HeartHandshake, MapPin, ShieldCheck, Sparkles } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { impactStats } from "@/lib/pawsos-data";
import rescueHero from "@/assets/pawsos-rescue-hero.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About PawSOS | Care, connected" },
    { name: "description", content: "Learn how PawSOS connects neighbors, volunteers, and rescue organizations to help street animals." },
    { property: "og:title", content: "About PawSOS" },
    { property: "og:description", content: "A neighborhood network built around one simple idea: care works better together." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="bg-background">
      <PublicHeader />
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 md:px-8 md:py-20 lg:grid-cols-[0.9fr_1.1fr]">
          <div><p className="text-xs font-bold uppercase tracking-normal text-primary">Why PawSOS exists</p><h1 className="mt-3 max-w-xl text-5xl font-semibold leading-[1.04] sm:text-6xl">Care should be <span className="text-primary">easy to find.</span></h1><p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground">Every day, someone notices an animal in need. PawSOS helps that moment reach the people who can make a difference — nearby, together, and with care.</p><div className="mt-8 flex flex-wrap gap-3"><Button asChild size="lg" className="bg-primary"><Link to="/signup">Join the network <ArrowRight /></Link></Button><Button asChild size="lg" variant="outline"><Link to="/report">Make a report</Link></Button></div></div>
          <div className="relative"><img src={rescueHero} alt="A volunteer gently helping a street dog" className="aspect-[1.18/1] w-full rounded-xl object-cover" /><div className="absolute -bottom-5 left-4 rounded-lg border border-paw-line bg-card p-4 shadow-md sm:left-7"><p className="font-display text-2xl font-semibold text-primary">One community.</p><p className="mt-1 text-xs text-muted-foreground">Many hands ready to help.</p></div></div>
        </section>
        <section className="border-y border-paw-line bg-primary text-primary-foreground"><div className="mx-auto grid max-w-7xl gap-7 px-5 py-12 md:grid-cols-[0.8fr_1.2fr] md:items-center md:px-8 md:py-16"><div><p className="text-xs font-bold uppercase tracking-normal text-primary-foreground/70">Our belief</p><h2 className="mt-2 max-w-md text-3xl font-semibold leading-tight">Compassion gets stronger when it’s connected.</h2></div><p className="max-w-2xl text-sm leading-7 text-primary-foreground/80">A person who spots an animal shouldn’t have to figure everything out alone. We bring together residents, trusted rescuers, volunteers, and local organizations so the next step is clearer — and help can arrive sooner.</p></div></section>
        <section className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20"><div className="mb-9"><p className="text-xs font-bold uppercase tracking-normal text-primary">How we show up</p><h2 className="mt-2 text-3xl font-semibold">Built around care, not complexity.</h2></div><div className="grid gap-5 md:grid-cols-3">{[
          { icon: MapPin, title: "Local by design", text: "Rescue calls reach the people and organizations closest to the animal." },
          { icon: HeartHandshake, title: "Better together", text: "Neighbors, volunteers, and rescue teams can coordinate around one shared report." },
          { icon: ShieldCheck, title: "Trust at every step", text: "Clear updates help everyone understand what’s happening and how to help." },
        ].map((value) => <article key={value.title} className="rounded-lg border border-paw-line bg-card p-6"><span className="grid size-11 place-items-center rounded-md bg-paw-sage/55 text-primary"><value.icon className="size-5" /></span><h3 className="mt-5 text-xl font-semibold">{value.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{value.text}</p></article>)}</div></section>
        <section className="border-y border-paw-line bg-paw-cream"><div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-3 md:px-8">{impactStats.map((stat) => <div key={stat.label} className="flex items-center gap-4"><Sparkles className="size-5 text-accent" /><div><p className="font-display text-3xl font-semibold text-primary">{stat.value}</p><p className="mt-1 text-sm text-muted-foreground">{stat.label}</p></div></div>)}</div></section>
        <section className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-16 md:flex-row md:items-center md:justify-between md:px-8 md:py-20"><div><p className="text-xs font-bold uppercase tracking-normal text-primary">Be the person who noticed</p><h2 className="mt-2 max-w-2xl text-3xl font-semibold leading-tight">Your next small act could be someone’s turning point.</h2></div><Button asChild size="lg" className="w-fit bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/signup">Find your place in PawSOS <ArrowRight /></Link></Button></section>
      </main>
      <PublicFooter />
    </div>
  );
}