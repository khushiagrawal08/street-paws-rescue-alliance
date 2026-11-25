/*
# Restore authenticated report submission

1. Purpose
- Restore the missing Data API INSERT privilege required for signed-in reporters to create rescue requests.
- Keep the existing row-level security policy as the authority over which rows may be inserted.

2. Modified table
- `public.rescue_requests`
- Grant INSERT only for the columns submitted by the report form: `reporter_id`, `animal_type`, `condition`, `description`, `image_url`, `latitude`, `longitude`, `priority`, `status`, and `location`.
- Generated and server-managed columns such as `id`, `assigned_volunteer_id`, `created_at`, and `updated_at` remain excluded from client inserts.

3. Security
- No tables are created, removed, or altered.
- RLS remains enabled and unchanged.
- The existing authenticated INSERT policy continues to require a reporter-owned row, a reporter role, an open status, and no assigned volunteer.
- No INSERT privilege is granted to `anon`.

4. Important notes
- PostgreSQL table grants determine whether the request can reach the table; the existing RLS policy then determines whether the row is allowed.
- This grant fixes the missing permission without disabling RLS or broadening anonymous access.
*/

GRANT INSERT (
  reporter_id,
  animal_type,
  condition,
  description,
  image_url,
  latitude,
  longitude,
  priority,
  status,
  location
) ON TABLE public.rescue_requests TO authenticated;