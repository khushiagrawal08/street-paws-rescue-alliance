import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MailCheck, PawPrint } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import rescueHero from "@/assets/pawsos-rescue-hero.jpg";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [
    { title: "Reset your password | PawSOS" },
    { name: "description", content: "Request a password reset email to recover your PawSOS account." },
    { property: "og:title", content: "Reset your password | PawSOS" },
    { property: "og:description", content: "Recover your PawSOS account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const emailValue = String(formData.get("email") ?? "").trim();

    if (!emailValue || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      setError("Please enter a valid email address.");
      setLoading(false);
      return;
    }

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(emailValue, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (resetError) {
      const msg = resetError.message.toLowerCase();
      if (msg.includes("rate limit") || msg.includes("over_email_send_rate")) {
        setError("Too many requests. Please wait a minute before trying again.");
      } else if (msg.includes("user not found")) {
        setError("We couldn't find an account with that email address.");
      } else {
        setError(resetError.message || "Could not send the reset email. Please try again.");
      }
      setLoading(false);
      return;
    }

    setSent(true);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
        <section className="mx-auto w-full max-w-md py-3 lg:py-8">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to home</Link>
          {sent ? (
            <div className="mb-7">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-paw-sage/55 text-primary"><MailCheck className="size-8" /></span>
              <p className="mt-6 text-xs font-bold uppercase tracking-normal text-primary">Check your email</p>
              <h1 className="mt-2 text-4xl font-semibold">Reset link sent</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                We sent a password reset link to <span className="font-semibold text-foreground">{email}</span>. Click the link in the email to set a new password, then log in.
              </p>
            </div>
          ) : (
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-normal text-primary">Account recovery</p>
              <h1 className="mt-2 text-4xl font-semibold">Forgot your password?</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Enter your email address and we'll send you a link to reset your password.</p>
            </div>
          )}
          {error && (
            <div role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {error}
            </div>
          )}
          {sent ? (
            <div className="space-y-3">
              <Button asChild size="lg" className="h-12 w-full bg-primary text-primary-foreground">
                <Link to="/login">Back to log in</Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={() => { setSent(false); setError(null); }}>
                Use a different email
              </Button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block space-y-1.5 text-sm font-semibold">Email address<Input name="email" type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <Button type="submit" size="lg" disabled={loading} className="mt-2 h-12 w-full bg-primary text-primary-foreground">{loading ? "Sending..." : "Send reset link"}</Button>
              </form>
              <p className="mt-6 text-center text-sm text-muted-foreground">Remember your password? <Link to="/login" className="font-bold text-primary underline-offset-4 hover:underline">Log in</Link></p>
            </>
          )}
        </section>
        <aside className="relative hidden min-h-[570px] overflow-hidden rounded-xl bg-primary lg:block">
          <img src={rescueHero} alt="Volunteer caring for an animal on a city street" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-primary/45" />
          <div className="absolute inset-x-0 bottom-0 p-9 text-primary-foreground"><span className="inline-flex items-center gap-2.5 font-display text-xl font-semibold"><span className="grid size-10 place-items-center rounded-full bg-primary-foreground/15"><PawPrint className="size-5" /></span>PawSOS</span><p className="mt-10 max-w-md font-display text-4xl font-semibold leading-tight">A little care travels a long way.</p><p className="mt-3 max-w-sm text-sm leading-6 text-primary-foreground/85">People nearby are ready to make the next call for help count.</p></div>
        </aside>
      </main>
      <PublicFooter />
    </div>
  );
}
