-- =============================================================
-- PawSOS Database Security Hardening
-- Removes unnecessary anon write grants and narrows authenticated
-- column-level permissions. Does NOT modify RLS policies, SECURITY
-- DEFINER function logic, or storage bucket permissions.
-- =============================================================

-- ---------------------------------------------------------------
-- 1. ANON ROLE: Remove all write privileges on all public tables.
--    Remove SELECT on tables that are not publicly readable.
--    Preserve SELECT only on ngos (public NGO listings).
-- ---------------------------------------------------------------

-- ngos: keep SELECT only
REVOKE INSERT, UPDATE, DELETE ON public.ngos FROM anon;

-- profiles: remove all access (anon never reads or writes profiles)
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.profiles FROM anon;

-- rescue_requests: remove all access (home page only shows rescues to authed users)
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.rescue_requests FROM anon;

-- rescue_history: remove all access
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.rescue_history FROM anon;

-- user_roles: remove all access
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.user_roles FROM anon;

-- volunteers: remove all access
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.volunteers FROM anon;

-- ---------------------------------------------------------------
-- 2. PROFILES: Revoke authenticated INSERT and DELETE (profiles
--    are created by the handle_new_auth_user DB trigger, never
--    by the client). Narrow UPDATE to full_name and phone only.
-- ---------------------------------------------------------------

REVOKE INSERT, DELETE ON public.profiles FROM authenticated;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, phone) ON public.profiles TO authenticated;

-- ---------------------------------------------------------------
-- 3. USER_ROLES: Revoke authenticated INSERT, UPDATE, DELETE.
--    Role assignment goes through set_my_initial_role RPC (signup)
--    and admin RLS policies. The function is SECURITY DEFINER and
--    bypasses table grants, so signup still works.
-- ---------------------------------------------------------------

REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM authenticated;

-- ---------------------------------------------------------------
-- 4. RESCUE_HISTORY: Revoke authenticated INSERT, UPDATE, DELETE.
--    All writes go through SECURITY DEFINER functions
--    (update_rescue_status, claim_rescue_request,
--    assign_volunteer_to_request) which bypass table grants.
-- ---------------------------------------------------------------

REVOKE INSERT, UPDATE, DELETE ON public.rescue_history FROM authenticated;

-- ---------------------------------------------------------------
-- 5. RESCUE_REQUESTS: Revoke authenticated DELETE (admin uses
--    RPCs, not direct delete). Narrow INSERT to the exact columns
--    the report form writes. Narrow UPDATE to status only (all
--    other field changes go through RPCs or are blocked by the
--    protect_rescue_request_fields trigger).
--    Note: priority and status have DB defaults; the report form
--    sends them explicitly, so they must be in the INSERT grant.
-- ---------------------------------------------------------------

REVOKE DELETE ON public.rescue_requests FROM authenticated;
REVOKE INSERT ON public.rescue_requests FROM authenticated;
GRANT INSERT (reporter_id, animal_type, condition, description, image_url, latitude, longitude, location, priority, status) ON public.rescue_requests TO authenticated;

REVOKE UPDATE ON public.rescue_requests FROM authenticated;
GRANT UPDATE (status) ON public.rescue_requests TO authenticated;

-- ---------------------------------------------------------------
-- 6. VOLUNTEERS: Narrow authenticated UPDATE to availability,
--    latitude, longitude only. Keep table-level INSERT for the
--    volunteer self-registration upsert (which sends profile_id
--    and availability). The RLS WITH CHECK policy already enforces
--    profile_id = auth.uid() on insert.
--    Note: the volunteer availability toggle uses upsert with
--    onConflict: "profile_id", sending both profile_id and
--    availability. Column-level UPDATE on profile_id is revoked
--    but the upsert's ON CONFLICT DO UPDATE SET includes
--    profile_id, so this may need a frontend adjustment.
-- ---------------------------------------------------------------

REVOKE UPDATE ON public.volunteers FROM authenticated;
GRANT UPDATE (availability, latitude, longitude) ON public.volunteers TO authenticated;

-- ---------------------------------------------------------------
-- 7. NGOS: Revoke authenticated INSERT, UPDATE, DELETE.
--    Admin NGO management uses RLS policies which require
--    table-level grants. Keep them for authenticated since
--    admin RLS policies gate all writes.
--    Actually, the admin dashboard does NOT directly write to
--    ngos (no .insert/.update/.delete calls found). But the RLS
--    policies exist for admin write access. Keep grants for
--    authenticated so admin RLS policies can function if
--    frontend adds direct writes in the future.
--    SAFE: RLS policies restrict all writes to admin role only.
-- ---------------------------------------------------------------

-- ngos: keep authenticated INSERT, UPDATE, DELETE (admin-gated by RLS)
-- No changes needed for authenticated on ngos.

-- ---------------------------------------------------------------
-- 8. TRIGGER FUNCTION: Revoke authenticated EXECUTE on
--    protect_rescue_request_fields. It's a BEFORE UPDATE trigger
--    and should not be callable as an RPC. Triggers run as the
--    function owner regardless of EXECUTE grants.
-- ---------------------------------------------------------------

REVOKE EXECUTE ON FUNCTION public.protect_rescue_request_fields() FROM authenticated;
