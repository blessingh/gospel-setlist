-- Service flow sections per setlist song (worship, offering, communion)

do $$ begin
  create type public.gs_setlist_item_section as enum (
    'opening',
    'worship',
    'offering',
    'communion'
  );
exception when duplicate_object then null;
end $$;

alter table public.gs_setlist_items
  add column if not exists section public.gs_setlist_item_section not null default 'worship';

-- Shared setlist RPC: include per-song section
create or replace function public.gs_get_shared_setlist(
  p_legacy_id text,
  p_share_slug text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_setlist public.gs_setlists%rowtype;
  v_result jsonb;
begin
  select * into v_setlist
  from public.gs_setlists s
  where s.legacy_id = p_legacy_id
     or s.id::text = p_legacy_id
  order by s.created_at nulls last
  limit 1;

  if not found then
    return null;
  end if;

  if not (v_setlist.scope = 'shared' or v_setlist.share_enabled) then
    return null;
  end if;

  if p_share_slug is not null and btrim(p_share_slug) <> '' then
    if v_setlist.share_slug is distinct from p_share_slug then
      return null;
    end if;
  end if;

  select jsonb_build_object(
    'setlist',
    jsonb_build_object(
      'id', coalesce(v_setlist.legacy_id, v_setlist.id::text),
      'title', v_setlist.title,
      'service_date', v_setlist.service_date,
      'kind', v_setlist.kind,
      'sunday_slot', v_setlist.sunday_slot,
      'notes', v_setlist.notes,
      'scope', v_setlist.scope,
      'share_slug', v_setlist.share_slug,
      'share_enabled', v_setlist.share_enabled,
      'song_ids',
      coalesce(
        (
          select jsonb_agg(coalesce(sg.slug, sg.id::text) order by si.position)
          from public.gs_setlist_items si
          join public.gs_songs sg on sg.id = si.song_id
          where si.setlist_id = v_setlist.id
        ),
        '[]'::jsonb
      ),
      'song_notes',
      coalesce(
        (
          select jsonb_object_agg(
            coalesce(sg.slug, sg.id::text),
            coalesce(si.notes, '')
          )
          from public.gs_setlist_items si
          join public.gs_songs sg on sg.id = si.song_id
          where si.setlist_id = v_setlist.id
        ),
        '{}'::jsonb
      ),
      'song_sections',
      coalesce(
        (
          select jsonb_object_agg(
            coalesce(sg.slug, sg.id::text),
            si.section::text
          )
          from public.gs_setlist_items si
          join public.gs_songs sg on sg.id = si.song_id
          where si.setlist_id = v_setlist.id
        ),
        '{}'::jsonb
      )
    ),
    'songs',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', coalesce(sg.slug, sg.id::text),
            'title_ta', sg.title_ta,
            'title_en', sg.title_en,
            'title_translit', sg.title_translit,
            'language', sg.language,
            'original_key', sg.original_key,
            'time_signature', sg.time_signature,
            'tags', coalesce(to_jsonb(sg.tags), '[]'::jsonb),
            'chordpro_content', sg.chordpro_content
          )
          order by si.position
        )
        from public.gs_setlist_items si
        join public.gs_songs sg on sg.id = si.song_id
        where si.setlist_id = v_setlist.id
      ),
      '[]'::jsonb
    )
  )
  into v_result;

  return v_result;
end;
$$;