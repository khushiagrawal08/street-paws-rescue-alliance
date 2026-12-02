/*
# Assign volunteer role server-side at signup from auth metadata

1. Root cause being fixed
- The signup form stores the chosen account type in the new user's metadata
  (raw_user_meta_data -> 'initial_role', values 'reporter' or 'volunteer').
- The handle_new_auth_user trigger, which runs inside the database when the
  auth user is created, ignored that metadata and always inserted the
  'reporter' role. Volunteers therefore landed in user_roles as 'reporter'
  and were routed to the reporter dashboard.
- The client-side RPC fallback (set_my_initial_role) cannot run during the
  email-confirmation window (no session yet), so it never repaired this.

2. Function changes
- public.handle_new_auth_user() trigger function:
  - Still inserts a profile row exactly as before.
  - Now derives the initial role from NEW.raw_user_meta_data ->> 'initial_role'.
  - Only 'volunteer' is honored; any other value (including 'admin') falls
    back to 'reporter'. This closes admin self-assignment via metadata.
  - Inserts that single role. The reporter default applies when no metadata
    is present (normal neighbor signup is unchanged).

3. Security
- Trigger function remains SECURITY DEFINER with a locked search_path and
  no direct EXECUTE grants (unchanged).
- No RLS policy, table, or grant changes. No existing rows are modified.
- Existing users keep their current roles; the trigger only fires on new
  auth user creation.
- A user can later change their own metadata via updateUser, but the trigger
  runs only at signup, so this cannot escalate privileges afterward.

4. Notes
- CREATE OR REPLACE is idempotent; safe to re-apply.
- Fixes new signups only; if any existing test account was misassigned, its
  role must be corrected by an admin (no data changed here).
*/

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.email,
    NEW.phone
  )
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, updated_at = now();

  requested_role := NEW.raw_user_meta_data ->> 'initial_role';

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN requested_role = 'volunteer' THEN 'volunteer' ELSE 'reporter' END)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;
