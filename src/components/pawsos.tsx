import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Bell,
  HeartHandshake,
  House,
  LogOut,
  MapPin,
  PawPrint,
  Plus,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

type AuthUser = {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
} | null;

function getUserDisplayName(user: AuthUser): string {
  const meta = user?.user_metadata as { full_name?: string } | undefined;
  return meta?.full_name || user?.email || "PawSOS member";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" aria-label="PawSOS home" className="inline-flex items-center gap-2.5">
      <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
        <PawPrint className="size-5" strokeWidth={2.1} />
      </span>
      {!compact && (
        <span className="font-display text-[1.45rem] font-semibold leading-none tracking-normal text-foreground">
          Paw<span className="text-primary">SOS</span>
        </span>
      )}
    </Link>
  );
}

export function PublicHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="relative z-20 border-b border-paw-line bg-background/95">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-5 px-5 md:px-8">
        <Brand />
        <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm font-semibold text-muted-foreground md:flex">
          <Link to="/" activeOptions={{ exact: true }} className="transition-colors hover:text-primary">Home</Link>
          <Link to="/tracking" className="transition-colors hover:text-primary">Rescue map</Link>
          <Link to="/about" className="transition-colors hover:text-primary">Our work</Link>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/dashboard">My dashboard</Link>
              </Button>
              <Button variant="ghost" size="icon" aria-label="Log out" onClick={async () => { await signOut(); navigate({ to: "/" }); }}><LogOut className="size-4" /></Button>
            </>
          ) : (
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/login">Log in</Link>
            </Button>
          )}
          <Button asChild size="sm" className="bg-accent text-accent-foreground shadow-none hover:bg-accent/90">
            <Link to="/report"><Plus className="size-4" /> Report an animal</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-paw-line bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-8">
        <div className="flex items-center gap-3"><Brand compact /><span>Small acts. Safer streets.</span></div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link to="/about" className="hover:text-foreground">About PawSOS</Link>
          <Link to="/tracking" className="hover:text-foreground">Rescue tracking</Link>
          <Link to="/signup" className="hover:text-foreground">Join the network</Link>
        </div>
        <span>© 2026 PawSOS Network</span>
      </div>
    </footer>
  );
}

type DashboardSection = "overview" | "volunteer" | "admin" | "report" | "tracking";

type PawsosRole = "reporter" | "volunteer" | "admin";

type DashboardLink = {
  id: DashboardSection;
  label: string;
  to: string;
  icon: typeof House;
  roles?: PawsosRole[];
};

const dashboardLinks: DashboardLink[] = [
  { id: "overview", label: "My dashboard", to: "/dashboard", icon: House },
  { id: "volunteer", label: "Volunteer board", to: "/volunteer", icon: HeartHandshake, roles: ["volunteer", "admin"] },
  { id: "admin", label: "Network admin", to: "/admin", icon: ShieldCheck, roles: ["admin"] },
  { id: "report", label: "Report an animal", to: "/report", icon: Plus },
  { id: "tracking", label: "Rescue tracking", to: "/tracking", icon: MapPin },
];

export function DashboardFrame({
  active,
  eyebrow,
  title,
  subtitle,
  children,
}: {
  active: DashboardSection;
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();
  const displayName = getUserDisplayName(user);
  const initials = getInitials(displayName);

  const visibleLinks = dashboardLinks.filter(
    (item) => !item.roles || (role && item.roles.includes(role)),
  );
  const canVolunteer = role === "volunteer" || role === "admin";

  async function handleSignOut() {
    await signOut();
    navigate({ to: "/login" });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-paw-line bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8"><Brand />
            <span className="hidden border-l border-paw-line pl-7 text-sm font-medium text-muted-foreground md:inline">Rescue network</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <Button variant="ghost" size="icon" aria-label="Notifications" className="relative"><Bell /><span className="absolute right-2 top-2 size-2 rounded-full bg-accent" /></Button>
            <span className="hidden text-right sm:block"><span className="block text-sm font-semibold">{displayName}</span><span className="block text-xs text-muted-foreground">{role === "admin" ? "Coordinator" : role === "volunteer" ? "Volunteer" : "PawSOS member"}</span></span>
            <span className="grid size-10 place-items-center rounded-full bg-paw-sage text-sm font-bold text-primary">{initials}</span>
            <Button variant="ghost" size="icon" aria-label="Log out" onClick={handleSignOut}><LogOut /></Button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1480px] lg:grid-cols-[244px_minmax(0,1fr)]">
        <aside className="hidden min-h-[calc(100vh-72px)] border-r border-paw-line bg-card px-4 py-8 lg:block">
          <p className="px-3 pb-3 text-[11px] font-bold uppercase tracking-normal text-muted-foreground">Workspace</p>
          <nav aria-label="Dashboard navigation" className="space-y-1">
            {visibleLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.id} to={item.to} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors hover:bg-muted", active === item.id ? "bg-paw-sage/45 text-primary" : "text-muted-foreground")}>
                  <Icon className="size-[17px]" />{item.label}
                </Link>
              );
            })}
          </nav>
          {canVolunteer && (
          <div className="mt-10 rounded-md bg-paw-cream p-4">
            <span className="mb-3 grid size-9 place-items-center rounded-full bg-card text-primary"><Activity className="size-4" /></span>
            <p className="font-semibold">Every minute matters</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Your neighborhood has 3 open calls for help.</p>
            <Link to="/volunteer" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary">See nearby calls <ArrowRight className="size-3" /></Link>
          </div>
          )}
          <Link to="/" className="mt-8 flex items-center gap-3 px-3 text-sm font-semibold text-muted-foreground hover:text-foreground"><UserRound className="size-[17px]" />Back to PawSOS</Link>
        </aside>
        <main className="min-w-0 px-4 pb-12 pt-6 sm:px-6 lg:px-10 lg:pt-9">
          <nav aria-label="Quick navigation" className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {visibleLinks.map((item) => <Link key={item.id} to={item.to} className={cn("shrink-0 rounded-full border border-paw-line px-3 py-2 text-xs font-semibold", active === item.id ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>{item.label}</Link>)}
          </nav>
          <div className="mb-7 flex flex-col gap-4 border-b border-paw-line pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-normal text-primary">{eyebrow}</p><h1 className="mt-1.5 text-3xl font-semibold tracking-normal sm:text-4xl">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{subtitle}</p></div>
            <Link to="/report" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-accent px-4 text-sm font-bold text-accent-foreground transition-colors hover:bg-accent/90"><Plus className="size-4" /> New report</Link>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function MetricTile({ label, value, note, icon: Icon, tone = "green" }: {
  label: string;
  value: string;
  note: string;
  icon: typeof Activity;
  tone?: "green" | "orange";
}) {
  return (
    <div className="rounded-lg border border-paw-line bg-card p-5">
      <div className="flex items-start justify-between gap-3"><p className="text-sm font-medium text-muted-foreground">{label}</p><span className={cn("grid size-9 place-items-center rounded-md", tone === "orange" ? "bg-paw-orange-soft text-accent-foreground" : "bg-paw-sage/55 text-primary")}><Icon className="size-[18px]" /></span></div>
      <p className="mt-4 font-display text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

export function UrgencyTag({ urgency }: { urgency: "Urgent" | "Needs help" | "Safe" }) {
  const styles = {
    Urgent: "bg-paw-orange-soft text-accent-foreground",
    "Needs help": "bg-paw-cream text-foreground",
    Safe: "bg-paw-sage/55 text-primary",
  };
  return <span className={cn("inline-flex min-h-6 items-center rounded-full px-2.5 text-[11px] font-bold", styles[urgency])}>{urgency}</span>;
}

export function SectionHeading({ title, action }: { title: string; action?: ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{title}</h2>{action}</div>;
}