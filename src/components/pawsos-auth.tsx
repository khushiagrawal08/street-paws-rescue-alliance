import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, HeartHandshake, MailCheck, MailWarning, PawPrint, ShieldCheck, UserRound } from "lucide-react";

import { Brand, PublicFooter, PublicHeader } from "@/components/pawsos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import rescueHero from "@/assets/pawsos-rescue-hero.jpg";

type Role = "resident" | "volunteer" | "admin";

const roleToDashboard: Record<Role, string> = {
  resident: "/dashboard",
  volunteer: "/volunteer",
  admin: "/admin",
};

type SignupOutcome = "session" | "pending" | "error";

export function AuthPage({ mode, initialRole }: { mode: "login" | "signup"; initialRole?: "volunteer" }) {
  const [role, setRole] = useState<Role>(initialRole === "volunteer" ? "volunteer" : "resident");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signupOutcome, setSignupOutcome] = useState<SignupOutcome | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resendState, setResendState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [showUnconfirmedNotice, setShowUnconfirmedNotice] = useState(false);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const navigate = useNavigate();
  const isSignup = mode === "signup";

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
          ? "This confirmation link has expired. Please request a new one."
          : errorCode === "access_denied"
            ? "This confirmation link is no longer valid. Please request a new one."
            : "We couldn't verify your email from this link. Please request a new confirmation email.");
      setConfirmationError(message);
      if (params.get("email")) setPendingEmail(params.get("email"));
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  async function handleResendConfirmation() {
    if (!pendingEmail) return;
    setResendState("loading");
    setResendMessage(null);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: pendingEmail,
    });
    if (resendError) {
      setResendState("error");
      setResendMessage(resendError.message || "Could not resend the email. Please try again.");
    } else {
      setResendState("success");
      setResendMessage("Confirmation email sent. Check your inbox and spam folder.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    setShowUnconfirmedNotice(false);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    if (isSignup) {
      const fullName = String(formData.get("name") ?? "");
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, initial_role: role === "volunteer" ? "volunteer" : "reporter" },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setSignupOutcome("error");
        setLoading(false);
        return;
      }

      const userId = data.user?.id;

      if (data.session) {
        if (userId && role === "volunteer") {
          await supabase.rpc("set_my_initial_role", { _role: "volunteer" });
        }
        setSignupOutcome("session");
        navigate({ to: roleToDashboard[role] });
        return;
      }

      // No session: email confirmation is required. The role cannot be
      // assigned while unauthenticated; the volunteer intent was stored in
      // user metadata and is applied on first login below.

      setPendingEmail(email);
      setSignupOutcome("pending");
      setLoading(false);
    } else {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        const msg = signInError.message.toLowerCase();
        if (
          msg.includes("email not confirmed") ||
          msg.includes("not confirmed") ||
          msg.includes("email_not_confirmed")
        ) {
          setPendingEmail(email);
          setShowUnconfirmedNotice(true);
          setError(null);
          setLoading(false);
          return;
        }
        setError(signInError.message);
        setLoading(false);
        return;
      }

      const userId = data.user?.id;
      if (!userId) {
        setError("Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      const { data: roleRows, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);

      if (roleError) {
        setError("Signed in, but we couldn't load your role. Please try again.");
        setLoading(false);
        return;
      }

      const userRoles = (roleRows ?? []).map((r) => r.role as string);

      // First login after email-confirmed signup: apply the role the user
      // chose at signup. Only volunteer is honored here — admin can never be
      // self-assigned, and set_my_initial_role itself refuses once any other
      // role exists, so this is one-shot for brand-new accounts.
      if (userRoles.length === 1 && userRoles[0] === "reporter") {
        const initialRoleMeta = (data.user.user_metadata as { initial_role?: string } | null)?.initial_role;
        if (initialRoleMeta === "volunteer") {
          const { error: roleRpcError } = await supabase.rpc("set_my_initial_role", { _role: "volunteer" });
          if (!roleRpcError) userRoles.push("volunteer");
        }
      }

      const userRole: Role | null =
        userRoles.includes("admin") ? "admin"
        : userRoles.includes("volunteer") ? "volunteer"
        : userRoles.includes("reporter") ? "resident"
        : null;

      const destination =
        userRole === "admin"
          ? "/admin"
          : userRole === "volunteer"
            ? "/volunteer"
            : "/dashboard";

      navigate({ to: destination });
    }
  }

  function handleResetToForm() {
    setSignupOutcome(null);
    setPendingEmail(null);
    setResendState("idle");
    setResendMessage(null);
    setError(null);
    setConfirmationError(null);
  }

  if (isSignup && signupOutcome === "pending") {
    return (
      <div className="min-h-screen bg-background">
        <PublicHeader />
        <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <section className="mx-auto w-full max-w-md py-3 lg:py-8">
            <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to home</Link>
            <div className="mb-7">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-paw-sage/55 text-primary"><MailCheck className="size-8" /></span>
              <p className="mt-6 text-xs font-bold uppercase tracking-normal text-primary">Almost there</p>
              <h1 className="mt-2 text-4xl font-semibold">Check your email</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                We sent a confirmation link to <span className="font-semibold text-foreground">{pendingEmail}</span>. Click the link in the email to verify your address, then come back and log in.
              </p>
            </div>
            <div className="mb-6 rounded-lg border border-paw-line bg-card p-5">
              <p className="text-xs font-bold uppercase tracking-normal text-primary">What to do</p>
              <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
                <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">1</span>Open the email from PawSOS.</li>
                <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">2</span>Click the confirmation link inside.</li>
                <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-paw-sage/55 text-xs font-bold text-primary">3</span>Return here and log in to your account.</li>
              </ol>
            </div>
            {resendMessage && (
              <div
                role="status"
                className={`mb-4 rounded-md border px-4 py-3 text-sm font-medium ${
                  resendState === "success"
                    ? "border-primary/30 bg-primary/10 text-primary"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                }`}
              >
                {resendMessage}
              </div>
            )}
            <div className="space-y-3">
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="h-12 w-full border-paw-line"
                onClick={handleResendConfirmation}
                disabled={resendState === "loading"}
              >
                {resendState === "loading" ? "Sending..." : "Resend confirmation email"}
              </Button>
              <Button asChild size="lg" className="h-12 w-full bg-primary text-primary-foreground">
                <Link to="/login">Go to log in</Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={handleResetToForm}>
                Use a different email
              </Button>
            </div>
            <p className="mt-6 text-center text-xs text-muted-foreground">
              Didn't get the email? Check your spam folder, then resend. The link expires after a while — request a new one if needed.
            </p>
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
          <div className="mb-7"><p className="text-xs font-bold uppercase tracking-normal text-primary">PawSOS community</p><h1 className="mt-2 text-4xl font-semibold">{isSignup ? "Be part of the good." : "Welcome back."}</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">{isSignup ? "A safer street begins with people who care." : "Pick up where your neighborhood needs you."}</p></div>
          {isSignup && (
            <div className="mb-6 grid grid-cols-3 gap-2 rounded-lg bg-muted p-1.5" aria-label="Choose account type">
              {([
                { value: "resident", title: "Neighbor", icon: UserRound },
                { value: "volunteer", title: "Volunteer", icon: HeartHandshake },
                { value: "admin", title: "Coordinator", icon: ShieldCheck },
              ] as const).map((item) => <Button key={item.value} type="button" variant={role === item.value ? "secondary" : "ghost"} onClick={() => setRole(item.value)} className={`h-auto flex-col gap-1.5 rounded-md px-2 py-3 text-xs ${role === item.value ? "bg-card text-primary shadow-sm hover:bg-card" : "text-muted-foreground"}`}><item.icon className="size-4" />{item.title}</Button>)}
            </div>
          )}
          {confirmationError && !isSignup && (
            <div role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-4 text-sm">
              <div className="flex items-start gap-3">
                <MailWarning className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div className="flex-1">
                  <p className="font-semibold text-destructive">Confirmation link issue</p>
                  <p className="mt-1 text-muted-foreground">{confirmationError}</p>
                </div>
              </div>
              {pendingEmail && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <Button type="button" size="sm" variant="outline" className="border-destructive/30" onClick={handleResendConfirmation} disabled={resendState === "loading"}>
                    {resendState === "loading" ? "Sending..." : "Resend confirmation email"}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => { setConfirmationError(null); setPendingEmail(null); }}>Dismiss</Button>
                </div>
              )}
              {resendMessage && (
                <p className={`mt-3 text-xs font-medium ${resendState === "success" ? "text-primary" : "text-destructive"}`}>{resendMessage}</p>
              )}
            </div>
          )}
          {showUnconfirmedNotice && !isSignup && (
            <div role="alert" className="mb-4 rounded-md border border-primary/30 bg-primary/10 px-4 py-4 text-sm">
              <div className="flex items-start gap-3">
                <MailWarning className="mt-0.5 size-5 shrink-0 text-primary" />
                <div className="flex-1">
                  <p className="font-semibold text-primary">Email not confirmed yet</p>
                  <p className="mt-1 text-muted-foreground">You need to verify your email before logging in. Check your inbox for the confirmation link we sent to <span className="font-semibold text-foreground">{pendingEmail}</span>.</p>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button type="button" size="sm" variant="outline" className="border-primary/30" onClick={handleResendConfirmation} disabled={resendState === "loading"}>
                  {resendState === "loading" ? "Sending..." : "Resend confirmation email"}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => { setShowUnconfirmedNotice(false); setPendingEmail(null); }}>Back to log in</Button>
              </div>
              {resendMessage && (
                <p className={`mt-3 text-xs font-medium ${resendState === "success" ? "text-primary" : "text-destructive"}`}>{resendMessage}</p>
              )}
            </div>
          )}
          {error && (
            <div role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && <label className="block space-y-1.5 text-sm font-semibold">Full name<Input name="name" autoComplete="name" placeholder="Your name" required /></label>}
            <label className="block space-y-1.5 text-sm font-semibold">Email address<Input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
            <label className="block space-y-1.5 text-sm font-semibold">Password<span className="relative block"><Input name="password" type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "Create a password" : "Enter your password"} minLength={6} required className="pr-12" /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-0.5 text-muted-foreground">{showPassword ? <EyeOff /> : <Eye />}</Button></span></label>
            {!isSignup && <div className="flex justify-end"><Link to="/forgot-password" className="text-xs font-bold text-primary underline-offset-4 hover:underline">Forgot password?</Link></div>}
            <Button type="submit" size="lg" disabled={loading} className="mt-2 h-12 w-full bg-primary text-primary-foreground">{loading ? "Please wait..." : isSignup ? "Create my account" : "Sign in"}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">{isSignup ? "Already part of PawSOS?" : "New to PawSOS?"} <Link to={isSignup ? "/login" : "/signup"} className="font-bold text-primary underline-offset-4 hover:underline">{isSignup ? "Log in" : "Create an account"}</Link></p>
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
