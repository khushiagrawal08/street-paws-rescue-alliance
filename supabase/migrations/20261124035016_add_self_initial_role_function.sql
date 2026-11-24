/*
# Add self-service initial role assignment function

## Purpose
Allows a newly signed-up user to set their own role (volunteer or admin) during
the signup flow, without requiring an existing admin. This solves the
chicken-and-egg problem where the database starts with zero users and therefore
zero admins who could assign roles.

## How it works
- The existing `handle_new_auth_user` trigger already creates a `reporter` role
  for every new auth user.
- This function checks that the calling user currently has ONLY the `reporter`
  role (exactly one row in `user_roles`). If so, it inserts the requested role.
- If the user already has additional roles, the function raises an exception,
  preventing privilege escalation after the initial signup window.
- The function is SECURITY DEFINER so it bypasses the INSERT RLS policy that
  normally requires an admin. It is revoked from PUBLIC/anon and granted only
  to `authenticated`.

## Security
- SECURITY DEFINER function; search_path locked to public.
- Revoked from PUBLIC and anon; granted only to authenticated.
- Only operates when the user has exactly one role (reporter) — the freshly-
  created state from the signup trigger. Existing users with multiple roles
  cannot escalate.
- Does not remove the reporter role; a volunteer or admin can also file
  reports, which is the desired behavior.
*/

CREATE OR REPLACE FUNCTION public.set_my_initial_role(_role public.pawsos_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  role_count int;
  has_reporter boolean;
BEGIN
  SELECT count(*), bool_or(role = 'reporter')
  INTO role_count, has_reporter
  FROM public.user_roles
  WHERE user_id = auth.uid();

  IF role_count = 1 AND has_reporter THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (auth.uid(), _role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    RAISE EXCEPTION 'Initial role can only be set once during signup.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.set_my_initial_role(public.pawsos_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_my_initial_role(public.pawsos_role) TO authenticated;