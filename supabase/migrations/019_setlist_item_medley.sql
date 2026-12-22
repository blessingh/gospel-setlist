-- Medley: consecutive setlist items sharing medley_id display as one row (Song A / Song B).

alter table public.gs_setlist_items
  add column if not exists medley_id uuid;

comment on column public.gs_setlist_items.medley_id is
  'Optional group id; consecutive items with the same medley_id render as one medley row.';