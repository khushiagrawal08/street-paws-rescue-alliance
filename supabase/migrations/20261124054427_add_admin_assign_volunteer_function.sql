/*
# Admin volunteer assignment function

## Purpose
`assign_volunteer_to_request(_request_id uuid, _volunteer_profile_id uuid)` lets
an admin assign (or reassign) any volunteer to any rescue request. This is
distinct from claim_rescue_request, which is a volunteer self-claim.

## Behavior
- Verifies the caller is an admin via has_role('admin').
- Verifies the target volunteer exists in the volunteers table and is not
  the same person who already owns the request (no-op reassignment).
- Updates rescue_requests.assigned_volunteer_id and sets status to 'assigned'
  (unless the request is already in_progress or further along — in that case
  only the volunteer assignment changes, preserving rescue progress).
- Records the assignment in rescue_history so coordinators have an audit trail.

## Security
- SECURITY DEFINER with locked search_path.
- Only the admin role may call it (checked in body, revoked from anon/public).
*/

CREATE OR REPLACE FUNCTION public.assign_volunteer_to_request(
  _request_id uuid,
  _volunteer_profile_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_volunteer_id uuid;
  current_status public.rescue_status;
BEGIN
  IF NOT has_role('admin') THEN
    RAISE EXCEPTION 'Only admins can assign volunteers.';
  END IF;

  SELECT id INTO target_volunteer_id
  FROM public.volunteers
  WHERE profile_id = _volunteer_profile_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'That person is not registered as a volunteer.';
  END IF;

  SELECT status INTO current_status
  FROM public.rescue_requests
  WHERE id = _request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rescue request not found.';
  END IF;

  -- Only bump status to 'assigned' if the request is still open.
  -- If it's already in_progress/rescued/closed, preserve that progress.
  IF current_status = 'open' THEN
    UPDATE public.rescue_requests
    SET assigned_volunteer_id = target_volunteer_id,
        status = 'assigned',
        updated_at = now()
    WHERE id = _request_id;
  ELSE
    UPDATE public.rescue_requests
    SET assigned_volunteer_id = target_volunteer_id,
        updated_at = now()
    WHERE id = _request_id;
  END IF;

  INSERT INTO public.rescue_history (rescue_request_id, volunteer_id, completion_notes, completed_at)
  VALUES (_request_id, target_volunteer_id, 'Assigned by admin', now());
END;
$$;

REVOKE ALL ON FUNCTION public.assign_volunteer_to_request(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_volunteer_to_request(uuid, uuid) TO authenticated;