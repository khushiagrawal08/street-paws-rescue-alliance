import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, MapPin, PawPrint, UploadCloud } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/report")({
  beforeLoad: requireAuth(),
  head: () => ({ meta: [
    { title: "Report an animal in need | PawSOS" },
    { name: "description", content: "Share an animal’s location and condition to alert nearby PawSOS responders." },
    { property: "og:title", content: "Report an animal in need | PawSOS" },
    { property: "og:description", content: "Send a clear, local call for help to rescuers and volunteers." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ReportPage,
});

function ReportPage() {
  const [submitted, setSubmitted] = useState(false);
  const [location, setLocation] = useState("");
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Back to home</Link>
        {submitted ? <section className="mx-auto max-w-2xl py-14 text-center sm:py-20" aria-live="polite"><span className="mx-auto grid size-16 place-items-center rounded-full bg-paw-sage/55 text-primary"><CheckCircle2 className="size-8" /></span><p className="mt-6 text-xs font-bold uppercase tracking-normal text-primary">Report received in preview</p><h1 className="mt-2 text-4xl font-semibold">Thank you for showing up.</h1><p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted-foreground">Your sample report is ready to share with a rescue team. PawSOS is in preview mode, so it hasn’t been sent or saved.</p><div className="mx-auto mt-7 max-w-sm rounded-lg border border-paw-line bg-card p-5 text-left"><p className="text-xs font-bold text-muted-foreground">SAMPLE REPORT ID</p><p className="mt-1 font-display text-2xl font-semibold">PS-2049</p><p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4" />{location || "Indiranagar, Bengaluru"}</p></div><div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><Button asChild><Link to="/tracking">See rescue updates</Link></Button><Button variant="outline" onClick={() => setSubmitted(false)}>Make another report</Button></div></section> : (
          <div className="mx-auto grid max-w-6xl gap-10 py-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16 lg:py-12">
            <section className="lg:pt-6"><p className="text-xs font-bold uppercase tracking-normal text-primary">Help starts here</p><h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">Tell us what you saw.</h1><p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">A few details help nearby responders understand what’s needed and get there prepared.</p><div className="mt-8 flex items-start gap-3 rounded-lg bg-paw-cream p-4"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-card text-primary"><PawPrint className="size-4" /></span><p className="text-sm leading-6 text-muted-foreground">If the animal is in immediate danger, stay nearby only if it’s safe for you.</p></div><div className="mt-8 hidden rounded-lg border border-paw-line bg-card p-5 sm:block"><p className="text-xs font-bold uppercase tracking-normal text-primary">What happens next</p><ol className="mt-4 space-y-3 text-sm text-muted-foreground"><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">1</span>Nearby rescuers see the report.</li><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">2</span>A volunteer coordinates the next step.</li><li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">3</span>You can follow updates as help arrives.</li></ol></div></section>
            <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-paw-line bg-card p-5 sm:p-7">
              <div className="grid gap-5 sm:grid-cols-2"><label className="space-y-1.5 text-sm font-semibold">Animal type<select name="animalType" required defaultValue="" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"><option value="" disabled>Choose type</option><option>Dog</option><option>Cat</option><option>Bird</option><option>Other / unsure</option></select></label><label className="space-y-1.5 text-sm font-semibold">How urgent is it?<select name="urgency" required defaultValue="" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"><option value="" disabled>Choose urgency</option><option>Immediate danger</option><option>Needs help soon</option><option>Safe but needs care</option></select></label></div>
              <label className="block space-y-1.5 text-sm font-semibold">Where is the animal?<span className="relative block"><Input value={location} onChange={(event) => setLocation(event.target.value)} name="location" placeholder="Street, landmark, or neighborhood" required className="pr-12" /><MapPin className="absolute right-3 top-2.5 size-4 text-muted-foreground" /></span></label>
              <Button type="button" variant="outline" size="sm" className="border-paw-line" onClick={() => setLocation("12th Main, Indiranagar, Bengaluru")}><MapPin />Use my current area</Button>
              <label className="block space-y-1.5 text-sm font-semibold">What’s happening?<Textarea name="description" placeholder="Describe the animal’s condition and anything responders should know." rows={4} required /></label>
              <label className="block space-y-1.5 text-sm font-semibold">Add a photo <span className="font-normal text-muted-foreground">(optional)</span><span className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-paw-line bg-background px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"><UploadCloud className="size-5" />Choose a photo<input type="file" name="photo" accept="image/*" className="sr-only" /></span></label>
              <label className="block space-y-1.5 text-sm font-semibold">Your phone number<Input name="phone" type="tel" autoComplete="tel" placeholder="For responders to reach you" required /></label>
              <Button type="submit" size="lg" className="h-12 w-full bg-accent text-accent-foreground hover:bg-accent/90">Send rescue report <PawPrint /></Button>
              <p className="text-center text-xs text-muted-foreground">Preview only — reports are not sent or stored.</p>
            </form>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}