import type { Session } from "@supabase/supabase-js";
import { createRootRouteWithContext } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

export type PawsosRole = "reporter" | "volunteer" | "admin";

export type AuthContext = {
  session: Session | null;
  role: PawsosRole | null;
};

/**
 * Returns the current Supabase session and role, or null/null if not signed in.
 * Works on the client where the Supabase auth listener has initialized.
 */
export async function getAuthContext(): Promise<AuthContext> {
  if (typeof window === "undefined") {
    return { session: null, role: null };
  }
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session?.user) {
    return { session: null, role: null };
  }
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", session.user.id)
    .maybeSingle();
  return { session, role: (roleRow?.role as PawsosRole | null) ?? null };
}

type GuardOpts = {
  /** Roles allowed to access this route. If omitted, any authenticated user is allowed. */
  roles?: PawsosRole[];
  /** Where to send an unauthenticated user. Defaults to /login. */
  redirectTo?: string;
};

/**
 * Route `beforeLoad` guard. Checks auth and optional role.
 * Throws a redirect to the login page (with a return path) when the check fails.
 */
export function requireAuth({ roles, redirectTo = "/login" }: GuardOpts = {}) {
  return async ({ location }: { location: { pathname: string } }) => {
    const { session, role } = await getAuthContext();
    if (!session) {
      throw new (await import("@tanstack/react-router")).redirect({
        to: redirectTo,
        search: { redirect: location.pathname },
      });
    }
    if (roles && roles.length > 0 && (!role || !roles.includes(role))) {
      const fallback = role === "admin" ? "/admin" : role === "volunteer" ? "/volunteer" : "/dashboard";
      throw new (await import("@tanstack/react-router")).redirect({ to: fallback });
    }
  };
}

/**
 * Inverse guard for login/signup pages: redirect already-authenticated users to
 * their dashboard so they don't see the auth form after signing in.
 */
export function redirectIfAuthenticated() {
  return async () => {
    const { session, role } = await getAuthContext();
    if (!session) return;
    const to = role === "admin" ? "/admin" : role === "volunteer" ? "/volunteer" : "/dashboard";
    throw new (await import("@tanstack/react-router")).redirect({ to });
  };
}

// Re-exported so route files can type their context if needed.
export type { createRootRouteWithContext };
