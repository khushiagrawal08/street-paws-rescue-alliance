import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, HeartHandshake, PawPrint, ShieldCheck, UserRound } from "lucide-react";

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

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const [role, setRole] = useState<Role>("resident");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const isSignup = mode === "signup";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    if (isSignup) {
      const fullName = String(formData.get("name") ?? "");
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      const userId = data.user?.id;
      if (userId && role !== "resident") {
        const { error: roleError } = await supabase.rpc("set_my_initial_role", {
          _role: role,
        });
        if (roleError) {
          setError(
            "Your account was created, but we couldn't assign your role. Please try logging in.",
          );
          setLoading(false);
          return;
        }
      }

      if (userId && role === "resident") {
        await supabase.rpc("set_my_initial_role", { _role: "reporter" });
      }

      if (data.session) {
        navigate({ to: roleToDashboard[role] });
      } else {
        navigate({ to: "/login" });
      }
    } else {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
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

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto grid max-w-7xl gap-10 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
        <section className="mx-auto w-full max-w-md py-3 lg:py-8">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to home</Link>
          <div className="mb-7"><p className="text-xs font-bold uppercase tracking-normal text-primary">PawSOS community</p><h1 className="mt-2 text-4xl font-semibold">{isSignup ? "Be part of the good." : "Welcome back."}</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">{isSignup ? "A safer street begins with people who care." : "Pick up where your neighborhood needs you."}</p></div>
          <div className="mb-6 grid grid-cols-3 gap-2 rounded-lg bg-muted p-1.5" aria-label="Choose account type">
            {([
              { value: "resident", title: "Neighbor", icon: UserRound },
              { value: "volunteer", title: "Volunteer", icon: HeartHandshake },
              { value: "admin", title: "Coordinator", icon: ShieldCheck },
            ] as const).map((item) => <Button key={item.value} type="button" variant={role === item.value ? "secondary" : "ghost"} onClick={() => setRole(item.value)} className={`h-auto flex-col gap-1.5 rounded-md px-2 py-3 text-xs ${role === item.value ? "bg-card text-primary shadow-sm hover:bg-card" : "text-muted-foreground"}`}><item.icon className="size-4" />{item.title}</Button>)}
          </div>
          {error && (
            <div role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && <label className="block space-y-1.5 text-sm font-semibold">Full name<Input name="name" autoComplete="name" placeholder="Your name" required /></label>}
            <label className="block space-y-1.5 text-sm font-semibold">Email address<Input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
            <label className="block space-y-1.5 text-sm font-semibold">Password<span className="relative block"><Input name="password" type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "Create a password" : "Enter your password"} minLength={6} required className="pr-12" /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-0.5 text-muted-foreground">{showPassword ? <EyeOff /> : <Eye />}</Button></span></label>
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
