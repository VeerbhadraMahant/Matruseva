-- profiles_update let any user rewrite their own row, including role, so staff
-- could promote themselves to doctor with the anon key. RLS cannot limit
-- columns, so limit them with grants. The only user-client write is the
-- settings profile form; role/clinic_id are set by SECURITY DEFINER functions
-- and the service-role client, which these grants do not affect.
revoke update on public.profiles from authenticated;
grant update (full_name, degree, years_of_experience) on public.profiles to authenticated;
