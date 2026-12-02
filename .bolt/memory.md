# Project memory

## Product intent & audience

- **PawSOS** — community animal rescue network connecting neighbors who report animals in need with volunteers and coordinators.
- Three user tiers: Reporters (neighbors), Volunteers, and Admins (coordinators).

## Brand personality & voice

- Civic, warm, community-oriented; encouraging neighbors to help animals.

## Visual design & UX direction

- Existing UI must be preserved across all work; no redesigns or page layout changes.
- Header shows a log-out icon button when authenticated.
- Role-based dashboard surfaces: `/dashboard` (reporter), `/volunteer` (volunteer), `/admin` (admin).
- Signup form presents account types as Neighbor / Volunteer / Coordinator (mapped to reporter / volunteer / admin roles).
- Forms show inline error messages for invalid credentials or signup failures.

## Decisions, constraints & rationale

- Backend: existing Supabase project (already wired); do not create a new Supabase instance or duplicate tables.
- Auth: Supabase email/password only; no dummy auth or hardcoded credentials.
- Secrets/service-role keys never exposed in frontend; use anon key only.
- Package manager: **pnpm** (pinned at `pnpm@12.25.1` in `package.json` via `packageManager` field). `pnpm-lock.yaml` is the single source of truth; `bun.lock` deleted as leftover.
- Vercel deployment requires `packageManager` field in `package.json` to auto-select pnpm; without it Vercel defaults to npm, ignores the pnpm lockfile, and resolves fresh — causing `ETARGET` errors for nonexistent versions like `@babel/code-frame@7.29.17` (real pinned version is `7.29.7`).
- DB schema inspected before writing queries; existing tables include `profiles` and `user_roles`.
- `user_roles` supports **multiple roles per user** (e.g. reporter + volunteer). Role-fetch logic must not assume a single row — `.maybeSingle()` throws when 2+ rows exist; use multi-row handling instead.
- Signup flow: Supabase auth creates the user; `profiles` row is created automatically by an existing DB trigger; role inserted via DB function `set_my_initial_role`, which only succeeds when the user has exactly one role (the default `reporter`), preventing later privilege escalation.
- Session persistence: app subscribes to Supabase auth state changes to keep sessions alive across refreshes.
- Route protection: `/dashboard`, `/volunteer`, `/admin`, `/report` require auth; volunteer board requires volunteer or admin role; admin dashboard requires admin role; `/login` and `/signup` redirect authenticated users to their role dashboard.
- Key auth files: `pawsos-auth.tsx`, `auth-guard.ts` (guard re-export of `createRootRouteWithContext` removed as unused).
- Tests: 13 tests (9 routing + 4 signup-role) passing.

## Open questions & assumptions

- Assuming email confirmation is not required for immediate login after signup (test may reveal if Supabase email confirm flow is enabled).
- Password minimum length assumed ≥ 6 (per Supabase default).
- Role-to-route mapping is fixed; no UI for switching active role when a user holds multiple roles yet.
- No password reset / forgot-password flow mentioned yet.
- Workspace is not a git repo; changes must be manually copied/pushed to GitHub repo.