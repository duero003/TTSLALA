-- Applied to project wosyzphzpuhwrrmyhqgu as migration
-- 20261205230725_security_hardening_views_and_trigger.
-- Keep these statements aligned with the live schema migration.
ALTER VIEW public.public_profiles SET (security_invoker = true);
ALTER VIEW public.profiles_public SET (security_invoker = true);
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
