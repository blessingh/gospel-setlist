-- Stage quick-transpose favorites (Profile → saved on gs_user_settings).

alter table public.gs_user_settings
  add column if not exists favorite_transpose_keys text[] not null default '{}';

comment on column public.gs_user_settings.favorite_transpose_keys is
  'Musician transpose shortcuts for stage mode (e.g. D, G, Em, Am).';