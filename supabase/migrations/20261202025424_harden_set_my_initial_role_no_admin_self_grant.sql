/*
# Harden set_my_initial_role: forbid admin self-assignment

1. Purpose
- The signup form previously offered a "Coordinator" (admin) option, and the
  set_my_initial_role function would accept any role passed to it, including
  'admin'. Any visitor could therefore create an admin account.
- This migration keeps the function's one-time signup behavior but refuses
  'admin' as a self-assignable role. Only 'reporter' (the default) and
  'volunteer' can be self-assigned during signup.

2. Function changes
- public.set_my_initial_role(_role public.pawsos_role):
  - Adds an explicit guard: if _role = 'admin', raise an exception.
  - Unchanged: SECURITY DEFINER, locked search_path, execute granted only to
    authenticated, one-shot check (caller must currently have exactly one
    role, 'reporter').

3. Security
- No RLS policy changes.
- No table or grant changes.
- Admin roles remain assignable only through the existing admin-only RLS
  policies on user_roles (INSERT policy requires has_role('admin')).
- Preserves the legitimate signup flows: reporter (default) and volunteer.

4. Notes
- Safe to re-apply (CREATE OR REPLACE).
- No data is modified.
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
  IF _role = 'admin' THEN
    RAISE EXCEPTION 'Admin role cannot be self-assigned.';
  END IF;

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
