/*
# Volunteer claim + status update functions

## Purpose
1. `claim_rescue_request(_request_id uuid)` — atomically assigns an OPEN rescue
   request to the calling volunteer. The WHERE clause (`status = 'open' AND
   assigned_volunteer_id IS NULL`) makes the claim atomic at the database
   level, so if two volunteers click "accept" at the same moment, exactly one
   succeeds and the other gets FALSE back. Returns TRUE on success, FALSE if
   someone else claimed it first or the request no longer exists/is open.
2. `update_rescue_status(_request_id uuid, _new_status rescue_status, _notes text)` —
   advances an assigned request through the stages
   (assigned → in_progress → rescued → closed). Enforces the exact stage order,
   verifies the caller is the assigned volunteer (or an admin), updates
   rescue_requests, and records every transition as a row in rescue_history.

## Security
- Both functions are SECURITY DEFINER with a locked search_path.
- Both verify the caller holds the volunteer or admin role via has_role().
- Both create the caller's `volunteers` row on first use (idempotent upsert),
  since rescue_history requires a volunteers.id reference.
- Revoked from PUBLIC/anon; granted to authenticated only.
- Caller-supplied notes are stored in rescue_history.completion_notes.
*/

CREATE OR REPLACE FUNCTION public.claim_rescue_request(_request_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_volunteer_id uuid;
  claimed int;
BEGIN
  IF NOT has_role('volunteer') AND NOT has_role('admin') THEN
    RAISE EXCEPTION 'Only volunteers can accept rescue requests.';
  END IF;

  INSERT INTO public.volunteers (profile_id, availability)
  VALUES (auth.uid(), true)
  ON CONFLICT (profile_id) DO NOTHING;

  SELECT id INTO caller_volunteer_id
  FROM public.volunteers
  WHERE profile_id = auth.uid();

  UPDATE public.rescue_requests
  SET assigned_volunteer_id = caller_volunteer_id,
      status = 'assigned',
      updated_at = now()
  WHERE id = _request_id
    AND status = 'open'
    AND assigned_volunteer_id IS NULL;

  GET DIAGNOSTICS claimed = ROW_COUNT;
  RETURN claimed = 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_rescue_status(
  _request_id uuid,
  _new_status public.rescue_status,
  _notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_volunteer_id uuid;
  current_status public.rescue_status;
  is_admin boolean;
  current_assigned uuid;
BEGIN
  IF NOT has_role('volunteer') AND NOT has_role('admin') THEN
    RAISE EXCEPTION 'Only volunteers can update rescue status.';
  END IF;

  is_admin := has_role('admin');

  INSERT INTO public.volunteers (profile_id, availability)
  VALUES (auth.uid(), true)
  ON CONFLICT (profile_id) DO NOTHING;

  SELECT id INTO caller_volunteer_id
  FROM public.volunteers
  WHERE profile_id = auth.uid();

  SELECT status, assigned_volunteer_id
  INTO current_status, current_assigned
  FROM public.rescue_requests
  WHERE id = _request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rescue request not found.';
  END IF;

  IF NOT is_admin AND current_assigned IS DISTINCT FROM caller_volunteer_id THEN
    RAISE EXCEPTION 'You can only update rescues assigned to you.';
  END IF;

  IF NOT (
    (current_status = 'assigned' AND _new_status = 'in_progress') OR
    (current_status = 'in_progress' AND _new_status = 'rescued') OR
    (current_status = 'rescued' AND _new_status = 'closed')
  ) THEN
    RAISE EXCEPTION 'Cannot move from % to %.', current_status, _new_status;
  END IF;

  UPDATE public.rescue_requests
  SET status = _new_status,
      updated_at = now()
  WHERE id = _request_id;

  INSERT INTO public.rescue_history (rescue_request_id, volunteer_id, completion_notes, completed_at)
  VALUES (_request_id, caller_volunteer_id, _notes, now());
END;
$$;

REVOKE ALL ON FUNCTION public.claim_rescue_request(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_rescue_status(uuid, public.rescue_status, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_rescue_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_rescue_status(uuid, public.rescue_status, text) TO authenticated;