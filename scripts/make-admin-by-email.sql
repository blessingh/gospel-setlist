-- Run in Supabase SQL Editor (Dashboard → SQL).
-- Grants Gospel Setlist admin (edit songs, seed catalog).

insert into public.gs_user_settings (user_id, display_name, worship_role)
select
  id,
  coalesce(raw_user_meta_data->>'display_name', split_part(email, '@', 1)),
  'admin'
from auth.users
where email ilike 'blessingh84@gmail.com'
on conflict (user_id) do update set
  worship_role = 'admin',
  updated_at = now();