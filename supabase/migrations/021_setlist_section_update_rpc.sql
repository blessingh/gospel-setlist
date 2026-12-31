-- Ensure `opening` exists on older DBs (013 before opening was in CREATE TYPE).
do $$
begin
  if not exists (
    select 1
    from pg_enum e
    join pg_type t on e.enumtypid = t.oid
    where t.typname = 'gs_setlist_item_section'
      and e.enumlabel = 'opening'
  ) then
    alter type public.gs_setlist_item_section add value 'opening';
  end if;
exception
  when duplicate_object then null;
end $$;

create or replace function public.gs_set_setlist_item_section(
  p_setlist_app_id text,
  p_song_app_id text,
  p_section text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_setlist_id uuid;
  v_org_id uuid;
  v_song_id uuid;
  v_section public.gs_setlist_item_section;
  v_rows int;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  begin
    v_section := p_section::public.gs_setlist_item_section;
  exception
    when invalid_text_representation then
      raise exception
        'Invalid section "%". If Opening song fails, apply migration 021 on Supabase.',
        p_section;
  end;

  select s.id, s.organization_id
  into v_setlist_id, v_org_id
  from public.gs_setlists s
  where s.legacy_id = p_setlist_app_id
     or s.id::text = p_setlist_app_id
  order by s.created_at nulls last
  limit 1;

  if v_setlist_id is null then
    raise exception 'Setlist not found';
  end if;

  if not (
    exists (
      select 1
      from public.gs_setlists s
      where s.id = v_setlist_id
        and s.owner_user_id = auth.uid()
    )
    or public.gs_is_org_admin(v_org_id)
  ) then
    raise exception 'You do not have permission to edit this setlist';
  end if;

  select sg.id
  into v_song_id
  from public.gs_songs sg
  where sg.organization_id = v_org_id
    and (sg.slug = p_song_app_id or sg.id::text = p_song_app_id)
  limit 1;

  if v_song_id is null then
    raise exception 'Song not found in this church catalog';
  end if;

  update public.gs_setlist_items si
  set section = v_section
  where si.setlist_id = v_setlist_id
    and si.song_id = v_song_id;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Song is not on this setlist';
  end if;

  return v_section::text;
end;
$$;

grant execute on function public.gs_set_setlist_item_section(text, text, text)
  to authenticated;

notify pgrst, 'reload schema';