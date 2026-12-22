import { sampleSetlists } from '../../data/sampleSetlists'
import type { Song, SongLanguage } from '../../types/song'
import {
  normalizeSetlistSongSection,
  type SetlistSongSection,
} from '../setlists/sections'
import type { SetlistKind, SetlistScope, SetlistSummary, SundayServiceSlot } from '../../types/setlist'
import { SUNDAY_SLOT_LABEL } from '../../types/setlist'
import type {
  CreateSetlistInput,
  UpdateSetlistInput,
} from '../setlists/types'
import { supabase } from '../supabaseClient'
import {
  dbSetlistToApp,
  type DbSetlistItemRow,
  type DbSetlistRow,
  type SetlistSongsPayload,
} from './mappers'
import {
  getActiveOrganizationId,
  getOrganizationIdsForUser,
} from './org'
import {
  formatCalendarDateShort,
  normalizeServiceDate,
} from '../dates/calendarDate'
import { resolveSongUuidsBySlugs } from './songsApi'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function fetchSetlistSongDataForSetlists(
  setlistIds: string[],
): Promise<Map<string, SetlistSongsPayload>> {
  if (!supabase || setlistIds.length === 0) return new Map()

  const { data: items, error } = await supabase
    .from('gs_setlist_items')
    .select('setlist_id, position, song_id, notes, section, team_key, medley_id')
    .in('setlist_id', setlistIds)
    .order('position')

  if (error) throw new Error(error.message)

  const songUuidList = [...new Set((items ?? []).map((i) => i.song_id))]
  const { data: songs, error: songErr } = await supabase
    .from('gs_songs')
    .select('id, slug')
    .in('id', songUuidList)

  if (songErr) throw new Error(songErr.message)

  const slugByUuid = new Map(
    (songs ?? []).map((s) => [s.id, s.slug ?? s.id]),
  )

  const bySetlist = new Map<string, SetlistSongsPayload>()
  for (const row of (items ?? []) as DbSetlistItemRow[]) {
    const slug = slugByUuid.get(row.song_id)
    if (!slug) continue
    const bucket = bySetlist.get(row.setlist_id) ?? {
      songIds: [],
      songNotes: {},
      songSections: {},
      songTeamKeys: {},
      songMedleyIds: {},
    }
    bucket.songIds.push(slug)
    bucket.songNotes[slug] = row.notes?.trim() ?? ''
    bucket.songSections[slug] = normalizeSetlistSongSection(row.section)
    const teamKey = row.team_key?.trim() ?? ''
    if (teamKey) bucket.songTeamKeys[slug] = teamKey
    const medleyId = row.medley_id?.trim() ?? ''
    if (medleyId) bucket.songMedleyIds[slug] = medleyId
    bySetlist.set(row.setlist_id, bucket)
  }
  return bySetlist
}

function emptySetlistSongs(): SetlistSongsPayload {
  return {
    songIds: [],
    songNotes: {},
    songSections: {},
    songTeamKeys: {},
    songMedleyIds: {},
  }
}

async function fetchOrganizationMeta(
  orgIds: string[],
): Promise<Map<string, { slug: string; name: string }>> {
  if (!supabase || orgIds.length === 0) return new Map()
  const { data, error } = await supabase
    .from('gs_organizations')
    .select('id, slug, name')
    .in('id', orgIds)

  if (error) throw new Error(error.message)
  return new Map(
    (data ?? []).map((o) => [
      o.id as string,
      { slug: o.slug as string, name: o.name as string },
    ]),
  )
}

async function getSetlistOrganizationId(setlistUuid: string): Promise<string> {
  if (!supabase) throw new Error('Not connected')
  const { data, error } = await supabase
    .from('gs_setlists')
    .select('organization_id')
    .eq('id', setlistUuid)
    .single()
  if (error || !data) throw new Error(error?.message ?? 'Setlist not found')
  return data.organization_id as string
}

async function fetchFavoriteSetlistIds(
  userId: string,
): Promise<Set<string>> {
  if (!supabase) return new Set()
  const { data, error } = await supabase
    .from('gs_setlist_favorites')
    .select('setlist_id')
    .eq('user_id', userId)

  if (error) throw new Error(error.message)
  return new Set((data ?? []).map((r) => r.setlist_id))
}

export async function fetchSetlistsFromDb(
  userId: string,
): Promise<SetlistSummary[]> {
  if (!supabase) return []
  const orgIds = await getOrganizationIdsForUser(userId)
  if (orgIds.length === 0) return []

  const { data, error } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .in('organization_id', orgIds)

  if (error) throw new Error(error.message)
  const rows = (data ?? []) as DbSetlistRow[]
  const ids = rows.map((r) => r.id)
  const uniqueOrgIds = [...new Set(rows.map((r) => r.organization_id))]
  const [songMap, favorites, orgMeta] = await Promise.all([
    fetchSetlistSongDataForSetlists(ids),
    fetchFavoriteSetlistIds(userId),
    fetchOrganizationMeta(uniqueOrgIds),
  ])

  return rows.map((row) =>
    dbSetlistToApp(
      row,
      songMap.get(row.id) ?? emptySetlistSongs(),
      favorites.has(row.id),
      orgMeta.get(row.organization_id),
    ),
  )
}

export async function seedSetlistsIfEmpty(userId: string): Promise<boolean> {
  if (!supabase) return false
  const orgId = await getActiveOrganizationId(userId)
  const { count, error: countError } = await supabase
    .from('gs_setlists')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', orgId)

  if (countError) throw new Error(countError.message)
  if ((count ?? 0) > 0) return false

  const slugToUuid = await resolveSongUuidsBySlugs(
    orgId,
    [...new Set(sampleSetlists.flatMap((s) => s.songIds))],
  )

  for (const sample of sampleSetlists) {
    const { data: inserted, error } = await supabase
      .from('gs_setlists')
      .insert({
        organization_id: orgId,
        title: sample.title,
        service_date: sample.serviceDate,
        notes: sample.notes ?? null,
        is_shared: sample.scope === 'shared',
        owner_user_id: sample.scope === 'personal' ? userId : userId,
        kind: sample.kind,
        sunday_slot: sample.sundaySlot ?? null,
        share_enabled: sample.shareEnabled,
        scope: sample.scope,
        legacy_id: sample.id,
        share_slug: sample.shareSlug ?? null,
      })
      .select('id')
      .single()

    if (error || !inserted) throw new Error(error?.message ?? 'Seed setlist failed')

    const items = sample.songIds
      .map((slug, index) => {
        const songUuid = slugToUuid.get(slug)
        if (!songUuid) return null
        return {
          setlist_id: inserted.id,
          song_id: songUuid,
          position: index + 1,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)

    if (items.length > 0) {
      const { error: itemErr } = await supabase
        .from('gs_setlist_items')
        .insert(items)
      if (itemErr) throw new Error(itemErr.message)
    }

    if (sample.isFavorite) {
      await supabase.from('gs_setlist_favorites').upsert({
        user_id: userId,
        setlist_id: inserted.id,
      })
    }
  }

  return true
}

async function setlistUuidByAppId(appId: string): Promise<string | null> {
  if (!supabase) return null
  const { data: byLegacy } = await supabase
    .from('gs_setlists')
    .select('id')
    .eq('legacy_id', appId)
    .maybeSingle()
  if (byLegacy?.id) return byLegacy.id

  const { data: byUuid } = await supabase
    .from('gs_setlists')
    .select('id')
    .eq('id', appId)
    .maybeSingle()
  return byUuid?.id ?? null
}

export async function createSetlistInDb(
  input: CreateSetlistInput,
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const orgId =
    input.organizationId ?? (await getActiveOrganizationId(userId))
  const songIds = input.songIds ?? []
  const shareSlug =
    input.scope === 'shared' || input.shareEnabled
      ? slugify(`${input.title}-${input.serviceDate ?? 'nodate'}`)
      : undefined

  const { data, error } = await supabase
    .from('gs_setlists')
    .insert({
      organization_id: orgId,
      title: input.title,
      service_date: input.serviceDate,
      notes: input.notes ?? null,
      is_shared: input.scope === 'shared',
      owner_user_id: userId,
      kind: input.kind,
      sunday_slot: input.sundaySlot ?? null,
      share_enabled: input.shareEnabled ?? input.scope === 'shared',
      scope: input.scope,
      share_slug: shareSlug ?? null,
    })
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Create failed')

  const slugMap = await resolveSongUuidsBySlugs(orgId, songIds)
  const items = songIds
    .map((slug, index) => {
      const uuid = slugMap.get(slug)
      if (!uuid) return null
      return {
        setlist_id: data.id,
        song_id: uuid,
        position: index + 1,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)

  if (items.length > 0) {
    const { error: itemErr } = await supabase
      .from('gs_setlist_items')
      .insert(items)
    if (itemErr) throw new Error(itemErr.message)
  }

  return dbSetlistToApp(
    data as DbSetlistRow,
    { songIds, songNotes: {}, songSections: {}, songTeamKeys: {}, songMedleyIds: {} },
    false,
  )
}

export async function createSundayPairInDb(
  serviceDate: string,
  userId: string,
  scope: CreateSetlistInput['scope'] = 'shared',
  organizationId?: string,
): Promise<SetlistSummary[]> {
  const slots = ['first', 'second'] as const
  const dateLabel = formatCalendarDateShort(serviceDate)

  const created: SetlistSummary[] = []
  for (const slot of slots) {
    const title = `Sunday ${dateLabel} — ${SUNDAY_SLOT_LABEL[slot]}`
    created.push(
      await createSetlistInDb(
        {
          title,
          scope,
          serviceDate,
          kind: 'sunday',
          sundaySlot: slot,
          notes:
            slot === 'first'
              ? 'Tamil / English worship — first gathering'
              : 'Tamil / English worship — second gathering',
          songIds: [],
          shareEnabled: scope === 'shared',
          organizationId,
        },
        userId,
      ),
    )
  }
  return created
}

export async function updateSetlistDetailsInDb(
  appSetlistId: string,
  userId: string,
  input: UpdateSetlistInput,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const patch: {
    title?: string
    service_date?: string | null
    notes?: string | null
  } = {}

  if (input.title !== undefined) {
    const title = input.title.trim()
    if (!title) throw new Error('Title is required')
    patch.title = title
  }
  if (input.serviceDate !== undefined) {
    patch.service_date = input.serviceDate
  }
  if (input.notes !== undefined) {
    patch.notes = input.notes?.trim() ? input.notes.trim() : null
  }

  if (Object.keys(patch).length === 0) {
    throw new Error('Nothing to update')
  }

  const { data, error } = await supabase
    .from('gs_setlists')
    .update(patch)
    .eq('id', setlistUuid)
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Update failed')

  const favorites = await fetchFavoriteSetlistIds(userId)
  const songMap = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    data as DbSetlistRow,
    songMap.get(setlistUuid) ?? emptySetlistSongs(),
    favorites.has(setlistUuid),
  )
}

export async function updateSetlistShareInDb(
  appId: string,
  shareEnabled: boolean,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const { data: current, error: readErr } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .eq('id', setlistUuid)
    .single()

  if (readErr || !current) throw new Error(readErr?.message ?? 'Not found')

  const row = current as DbSetlistRow
  const shareSlug = shareEnabled
    ? row.share_slug ??
      slugify(`${row.title}-${row.service_date ?? appId}`)
    : row.scope === 'shared'
      ? row.share_slug
      : null

  const { data, error } = await supabase
    .from('gs_setlists')
    .update({
      share_enabled: shareEnabled,
      share_slug: shareSlug,
    })
    .eq('id', setlistUuid)
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Update failed')

  const songMap = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    data as DbSetlistRow,
    songMap.get(setlistUuid) ?? emptySetlistSongs(),
    false,
  )
}

export async function addSongToSetlistInDb(
  appSetlistId: string,
  songSlug: string,
  userId: string,
  section: SetlistSongSection = 'worship',
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const setlistUuidConfirmed = setlistUuid
  const orgId = await getSetlistOrganizationId(setlistUuidConfirmed)
  const slugMap = await resolveSongUuidsBySlugs(orgId, [songSlug])
  const songUuid = slugMap.get(songSlug)
  if (!songUuid) throw new Error('Song not found')

  const { data: existingItems, error: listErr } = await supabase
    .from('gs_setlist_items')
    .select('position, song_id')
    .eq('setlist_id', setlistUuidConfirmed)
    .order('position')

  if (listErr) throw new Error(listErr.message)

  if ((existingItems ?? []).some((i) => i.song_id === songUuid)) {
    throw new Error('Song is already on this setlist')
  }

  const nextPosition =
    (existingItems ?? []).reduce(
      (max, row) => Math.max(max, row.position),
      0,
    ) + 1

  const { error: insertErr } = await supabase.from('gs_setlist_items').insert({
    setlist_id: setlistUuid,
    song_id: songUuid,
    position: nextPosition,
    section,
  })

  if (insertErr) throw new Error(insertErr.message)

  const { data: row, error: fetchErr } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .eq('id', setlistUuid)
    .single()

  if (fetchErr || !row) throw new Error(fetchErr?.message ?? 'Reload failed')

  const favorites = await fetchFavoriteSetlistIds(userId)
  const songMap = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    row as DbSetlistRow,
    songMap.get(setlistUuid) ?? emptySetlistSongs(),
    favorites.has(setlistUuid),
  )
}

export async function reorderSetlistSongsInDb(
  appSetlistId: string,
  orderedSongSlugs: string[],
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const orgId = await getSetlistOrganizationId(setlistUuid)
  const slugMap = await resolveSongUuidsBySlugs(orgId, orderedSongSlugs)

  const { data: existingItems, error: notesErr } = await supabase
    .from('gs_setlist_items')
    .select('song_id, notes, section, team_key, medley_id')
    .eq('setlist_id', setlistUuid)

  if (notesErr) throw new Error(notesErr.message)

  const metaBySongUuid = new Map(
    (existingItems ?? []).map((row) => [
      row.song_id as string,
      {
        notes: (row.notes as string | null)?.trim() || null,
        section: normalizeSetlistSongSection(row.section as string | null),
        team_key: (row.team_key as string | null)?.trim() || null,
        medley_id: (row.medley_id as string | null) ?? null,
      },
    ]),
  )

  const items = orderedSongSlugs
    .map((slug, index) => {
      const songUuid = slugMap.get(slug)
      if (!songUuid) return null
      const meta = metaBySongUuid.get(songUuid)
      return {
        setlist_id: setlistUuid,
        song_id: songUuid,
        position: index + 1,
        notes: meta?.notes ?? null,
        section: meta?.section ?? 'worship',
        team_key: meta?.team_key ?? null,
        medley_id: meta?.medley_id ?? null,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)

  const { error: delErr } = await supabase
    .from('gs_setlist_items')
    .delete()
    .eq('setlist_id', setlistUuid)

  if (delErr) throw new Error(delErr.message)

  if (items.length > 0) {
    const { error: insErr } = await supabase
      .from('gs_setlist_items')
      .insert(items)
    if (insErr) throw new Error(insErr.message)
  }

  const { data: row, error: fetchErr } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .eq('id', setlistUuid)
    .single()

  if (fetchErr || !row) throw new Error(fetchErr?.message ?? 'Reload failed')

  const favorites = await fetchFavoriteSetlistIds(userId)
  const songData = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    row as DbSetlistRow,
    songData.get(setlistUuid) ?? {
      songIds: orderedSongSlugs.filter((slug) => slugMap.has(slug)),
      songNotes: {},
      songSections: {},
      songTeamKeys: {},
      songMedleyIds: {},
    },
    favorites.has(setlistUuid),
  )
}

export async function updateSetlistSongSectionInDb(
  appSetlistId: string,
  songSlug: string,
  section: SetlistSongSection,
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const orgId = await getSetlistOrganizationId(setlistUuid)
  const slugMap = await resolveSongUuidsBySlugs(orgId, [songSlug])
  const songUuid = slugMap.get(songSlug)
  if (!songUuid) throw new Error('Song not found')

  const { error } = await supabase
    .from('gs_setlist_items')
    .update({ section })
    .eq('setlist_id', setlistUuid)
    .eq('song_id', songUuid)

  if (error) throw new Error(error.message)

  const { data: row, error: fetchErr } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .eq('id', setlistUuid)
    .single()

  if (fetchErr || !row) throw new Error(fetchErr?.message ?? 'Reload failed')

  const favorites = await fetchFavoriteSetlistIds(userId)
  const songData = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    row as DbSetlistRow,
    songData.get(setlistUuid) ?? emptySetlistSongs(),
    favorites.has(setlistUuid),
  )
}

export async function updateSetlistSongNoteInDb(
  appSetlistId: string,
  songSlug: string,
  notes: string | null,
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const orgId = await getSetlistOrganizationId(setlistUuid)
  const slugMap = await resolveSongUuidsBySlugs(orgId, [songSlug])
  const songUuid = slugMap.get(songSlug)
  if (!songUuid) throw new Error('Song not found')

  const trimmed = notes?.trim() ?? ''
  const { error } = await supabase
    .from('gs_setlist_items')
    .update({ notes: trimmed ? trimmed : null })
    .eq('setlist_id', setlistUuid)
    .eq('song_id', songUuid)

  if (error) throw new Error(error.message)

  const { data: row, error: fetchErr } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .eq('id', setlistUuid)
    .single()

  if (fetchErr || !row) throw new Error(fetchErr?.message ?? 'Reload failed')

  const favorites = await fetchFavoriteSetlistIds(userId)
  const songData = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    row as DbSetlistRow,
    songData.get(setlistUuid) ?? emptySetlistSongs(),
    favorites.has(setlistUuid),
  )
}

export async function updateSetlistSongTeamKeyInDb(
  appSetlistId: string,
  songSlug: string,
  teamKey: string | null,
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const orgId = await getSetlistOrganizationId(setlistUuid)
  const slugMap = await resolveSongUuidsBySlugs(orgId, [songSlug])
  const songUuid = slugMap.get(songSlug)
  if (!songUuid) throw new Error('Song not found')

  const trimmed = teamKey?.trim() ?? ''
  const { error } = await supabase
    .from('gs_setlist_items')
    .update({ team_key: trimmed ? trimmed : null })
    .eq('setlist_id', setlistUuid)
    .eq('song_id', songUuid)

  if (error) throw new Error(error.message)

  const { data: row, error: fetchErr } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .eq('id', setlistUuid)
    .single()

  if (fetchErr || !row) throw new Error(fetchErr?.message ?? 'Reload failed')

  const favorites = await fetchFavoriteSetlistIds(userId)
  const songData = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    row as DbSetlistRow,
    songData.get(setlistUuid) ?? emptySetlistSongs(),
    favorites.has(setlistUuid),
  )
}

async function reloadSetlistSummaryForUser(
  setlistUuid: string,
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  const { data: row, error: fetchErr } = await supabase
    .from('gs_setlists')
    .select(
      'id, organization_id, title, service_date, notes, is_shared, owner_user_id, kind, sunday_slot, share_enabled, scope, legacy_id, share_slug',
    )
    .eq('id', setlistUuid)
    .single()

  if (fetchErr || !row) throw new Error(fetchErr?.message ?? 'Reload failed')

  const favorites = await fetchFavoriteSetlistIds(userId)
  const songData = await fetchSetlistSongDataForSetlists([setlistUuid])
  return dbSetlistToApp(
    row as DbSetlistRow,
    songData.get(setlistUuid) ?? emptySetlistSongs(),
    favorites.has(setlistUuid),
  )
}

export async function combineSetlistSongsAsMedleyInDb(
  appSetlistId: string,
  songSlugs: string[],
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  if (songSlugs.length < 2) {
    throw new Error('Choose at least two songs to combine')
  }
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const payloads = await fetchSetlistSongDataForSetlists([setlistUuid])
  const payload = payloads.get(setlistUuid) ?? emptySetlistSongs()
  const indices = songSlugs.map((slug) => payload.songIds.indexOf(slug))
  if (indices.some((i) => i < 0)) {
    throw new Error('One or more songs are not on this setlist')
  }
  const sorted = [...indices].sort((a, b) => a - b)
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] !== sorted[i - 1]! + 1) {
      throw new Error('Medley songs must be next to each other in the set order')
    }
  }

  const orgId = await getSetlistOrganizationId(setlistUuid)
  const slugMap = await resolveSongUuidsBySlugs(orgId, songSlugs)
  const medleyId = crypto.randomUUID()

  for (const slug of songSlugs) {
    const songUuid = slugMap.get(slug)
    if (!songUuid) throw new Error('Song not found')
    const { error } = await supabase
      .from('gs_setlist_items')
      .update({ medley_id: medleyId })
      .eq('setlist_id', setlistUuid)
      .eq('song_id', songUuid)
    if (error) throw new Error(error.message)
  }

  return reloadSetlistSummaryForUser(setlistUuid, userId)
}

export async function splitSetlistMedleyInDb(
  appSetlistId: string,
  songSlugs: string[],
  userId: string,
): Promise<SetlistSummary> {
  if (!supabase) throw new Error('Not connected')
  if (songSlugs.length === 0) throw new Error('No songs to split')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')

  const orgId = await getSetlistOrganizationId(setlistUuid)
  const slugMap = await resolveSongUuidsBySlugs(orgId, songSlugs)

  for (const slug of songSlugs) {
    const songUuid = slugMap.get(slug)
    if (!songUuid) throw new Error('Song not found')
    const { error } = await supabase
      .from('gs_setlist_items')
      .update({ medley_id: null })
      .eq('setlist_id', setlistUuid)
      .eq('song_id', songUuid)
    if (error) throw new Error(error.message)
  }

  return reloadSetlistSummaryForUser(setlistUuid, userId)
}

export async function deleteSetlistInDb(appSetlistId: string): Promise<void> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appSetlistId)
  if (!setlistUuid) throw new Error('Setlist not found')
  const { error } = await supabase
    .from('gs_setlists')
    .delete()
    .eq('id', setlistUuid)
  if (error) throw new Error(error.message)
}

export async function setSetlistFavoriteInDb(
  appId: string,
  userId: string,
  favorite: boolean,
): Promise<void> {
  if (!supabase) throw new Error('Not connected')
  const setlistUuid = await setlistUuidByAppId(appId)
  if (!setlistUuid) throw new Error('Setlist not found')

  if (favorite) {
    const { error } = await supabase.from('gs_setlist_favorites').upsert({
      user_id: userId,
      setlist_id: setlistUuid,
    })
    if (error) throw new Error(error.message)
    return
  }

  const { error } = await supabase
    .from('gs_setlist_favorites')
    .delete()
    .eq('user_id', userId)
    .eq('setlist_id', setlistUuid)
  if (error) throw new Error(error.message)
}

export interface SharedSetlistPayload {
  setlist: SetlistSummary
  songs: Song[]
}

type SharedSetlistRpcRow = {
  setlist: {
    id: string
    title: string
    service_date: string | null
    kind: SetlistKind
    sunday_slot: SundayServiceSlot | null
    notes: string | null
    scope: SetlistScope
    share_slug: string | null
    share_enabled: boolean
    song_ids: string[]
    song_notes?: Record<string, string> | null
    song_sections?: Record<string, string> | null
    song_team_keys?: Record<string, string> | null
    song_medley_ids?: Record<string, string> | null
  }
  songs: {
    id: string
    title_ta: string | null
    title_en: string | null
    title_translit: string | null
    language: SongLanguage
    original_key: string
    time_signature: string
    tags: string[] | null
    chordpro_content: string
  }[]
}

/** Anonymous / shared-link load — current DB order and songs, not static samples */
export async function fetchSharedSetlistFromDb(
  legacyId: string,
  shareSlug?: string | null,
): Promise<SharedSetlistPayload | null> {
  if (!supabase) return null

  const { data, error } = await supabase.rpc('gs_get_shared_setlist', {
    p_legacy_id: legacyId,
    p_share_slug: shareSlug?.trim() ? shareSlug.trim() : null,
  })

  if (error) throw new Error(error.message)
  if (!data) return null

  const row = data as SharedSetlistRpcRow
  const songIds = row.setlist.song_ids ?? []

  const setlist: SetlistSummary = {
    id: row.setlist.id,
    title: row.setlist.title,
    serviceDate: normalizeServiceDate(row.setlist.service_date),
    kind: row.setlist.kind,
    sundaySlot: row.setlist.sunday_slot ?? undefined,
    notes: row.setlist.notes ?? undefined,
    scope: row.setlist.scope,
    isFavorite: false,
    songCount: songIds.length,
    songIds,
    songNotes: row.setlist.song_notes ?? {},
    songTeamKeys: row.setlist.song_team_keys ?? {},
    songMedleyIds: row.setlist.song_medley_ids ?? {},
    songSections: Object.fromEntries(
      Object.entries(row.setlist.song_sections ?? {}).map(([id, sec]) => [
        id,
        normalizeSetlistSongSection(sec),
      ]),
    ),
    shareSlug: row.setlist.share_slug ?? undefined,
    shareEnabled: row.setlist.share_enabled,
  }

  const songs: Song[] = (row.songs ?? []).map((s) => ({
    id: s.id,
    titleTa: s.title_ta ?? undefined,
    titleEn: s.title_en ?? undefined,
    titleTranslit: s.title_translit ?? undefined,
    language: s.language,
    originalKey: s.original_key,
    timeSignature: s.time_signature,
    tags: s.tags ?? [],
    chordproContent: s.chordpro_content,
    isFavorite: false,
  }))

  return { setlist, songs }
}

export async function isSetlistOwnedByUser(
  appId: string,
  userId: string,
): Promise<boolean> {
  if (!supabase) return false
  const setlistUuid = await setlistUuidByAppId(appId)
  if (!setlistUuid) return false
  const { data } = await supabase
    .from('gs_setlists')
    .select('owner_user_id')
    .eq('id', setlistUuid)
    .maybeSingle()
  return data?.owner_user_id === userId
}