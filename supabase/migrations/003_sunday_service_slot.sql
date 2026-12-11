-- Sunday two-service standard + share flags on setlists

create type public.sunday_service_slot as enum ('first', 'second');
create type public.setlist_kind as enum ('sunday', 'general');

alter table public.setlists
  add column if not exists kind public.setlist_kind not null default 'general',
  add column if not exists sunday_slot public.sunday_service_slot,
  add column if not exists share_enabled boolean not null default true;

comment on column public.setlists.sunday_slot is
  'For kind=sunday: first or second Sunday service on service_date';

comment on column public.setlists.share_enabled is
  'Team lists default true; personal lists opt-in for public link';