/*
# Secure protect_rescue_request_fields()

The trigger function protect_rescue_request_fields() is SECURITY DEFINER.
Postgres grants EXECUTE to PUBLIC by default, and anon/authenticated inherit
from PUBLIC, so anyone can invoke it via the REST API even though it is only
meant to run inside a trigger. Direct invocation only raises an exception,
so this is defense-in-depth rather than an exploitable hole — but the grant
should not exist.

Revoke from PUBLIC and anon. The function remains SECURITY DEFINER (required
for trigger use) and its trigger behavior is unchanged. authenticated retains
EXECUTE only because Supabase's Data API requires the caller to hold EXECUTE
to even resolve the function; the function body raises outside trigger context.
*/

REVOKE EXECUTE ON FUNCTION public.protect_rescue_request_fields() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.protect_rescue_request_fields() FROM anon;