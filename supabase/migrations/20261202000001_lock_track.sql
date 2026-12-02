-- Lock track_id after signup: remove client update policy on le_profiles.
drop policy if exists "le_profiles_update_own" on public.le_profiles;
