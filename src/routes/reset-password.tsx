import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, PawPrint } from "lucide-react";

import { PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import rescueHero from "@/assets/pawsos-rescue-hero.jpg";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Set a new password | PawSOS" },
    { name: "description", content: "Set a new password for your PawSOS account." },
    { property: "og:title", content: "Set a new password | PawSOS" },
    { property: "og:description", content: "Recover your PawSOS account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const params = new URLSearchParams(hash);
    const errorCode = params.get("error_code");
    const errorDescription = params.get("error_description");
    const error = params.get("error");
    if (errorCode || errorDescription || error) {
      const message =
        errorDescription ||
        (errorCode === "otp_expired"
          ? "This password reset link has expired. Please request a new one."
          : errorCode === "access_denied"
            ? "This password reset link is no longer valid. Please request a new one."
            : "We couldn't verify this password reset link. Please request a new one.");
      setLinkError(message);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The two passwords don't match. Please make sure they're identical.");
      return;
    }

    setLoading(true);

    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      const msg = updateError.message.toLowerCase();
      if (msg.includes("rate limit") || msg.includes("over_email_send_rate")) {
        setError("Too many attempts. Please wait a moment before trying again.");
      } else if (msg.includes("same password") || msg.includes("been pwned")) {
        setError("Please choose a different password from your current one.");
      } else {
        setError(updateError.message || "Could not update your password. Please try again.");
      }
      setLoading(false);
      return;
    }

    setUpdated(true);
    setLoading(false);
    setTimeout(() => navigate({ to: "/login" }), 2000);
  }

  if (linkError) {
    return (
      <div className="min-h-screen bg-background">
        <PublicHeader />
        <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <section className="mx-auto w-full max-w-md py-3 lg:py-8">
            <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to home</Link>
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-normal text-primary">Password reset</p>
              <h1 className="mt-2 text-4xl font-semibold">Link not valid</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{linkError}</p>
            </div>
            <Button asChild size="lg" className="h-12 w-full bg-primary text-primary-foreground">
              <Link to="/forgot-password">Request a new reset link</Link>
            </Button>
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

  if (updated) {
    return (
      <div className="min-h-screen bg-background">
        <PublicHeader />
        <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <section className="mx-auto w-full max-w-md py-3 lg:py-8">
            <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to home</Link>
            <div className="mb-7 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-paw-sage/55 text-primary"><CheckCircle2 className="size-8" /></span>
              <p className="mt-6 text-xs font-bold uppercase tracking-normal text-primary">All set</p>
              <h1 className="mt-2 text-4xl font-semibold">Password updated</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Your new password is ready. Redirecting you to log in...</p>
            </div>
            <Button asChild size="lg" className="h-12 w-full bg-primary text-primary-foreground">
              <Link to="/login">Go to log in</Link>
            </Button>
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

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
        <section className="mx-auto w-full max-w-md py-3 lg:py-8">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to home</Link>
          <div className="mb-7">
            <span className="grid size-12 place-items-center rounded-full bg-paw-sage/55 text-primary"><KeyRound className="size-6" /></span>
            <p className="mt-6 text-xs font-bold uppercase tracking-normal text-primary">Set a new password</p>
            <h1 className="mt-2 text-4xl font-semibold">Choose your new password</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Enter a new password for your account. Make it at least 6 characters.</p>
          </div>
          {error && (
            <div role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-semibold">New password<span className="relative block"><Input name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Enter your new password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-12" /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-0.5 text-muted-foreground">{showPassword ? <EyeOff /> : <Eye />}</Button></span></label>
            <label className="block space-y-1.5 text-sm font-semibold">Confirm new password<span className="relative block"><Input name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Re-enter your new password" minLength={6} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="pr-12" /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-0.5 text-muted-foreground">{showPassword ? <EyeOff /> : <Eye />}</Button></span></label>
            <Button type="submit" size="lg" disabled={loading} className="mt-2 h-12 w-full bg-primary text-primary-foreground">{loading ? "Updating..." : "Update password"}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">Didn't request this? <Link to="/forgot-password" className="font-bold text-primary underline-offset-4 hover:underline">Request a new link</Link></p>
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
