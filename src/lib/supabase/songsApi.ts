import { sampleSongs } from '../../data/sampleSongs'
import type { Song } from '../../types/song'
import {
  inputToSong,
  slugifySongId,
  type SongInput,
} from '../songs/catalog'
import { supabase } from '../supabaseClient'
import {
  appSongToDb,
  dbSongToApp,
  type DbSongRow,
} from './mappers'
import { getActiveOrganizationId } from './org'

async function songUuidBySlug(
  orgId: string,
  slug: string,
): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase
    .from('gs_songs')
    .select('id')
    .eq('organization_id', orgId)
    .eq('slug', slug)
    .maybeSingle()
  return data?.id ?? null
}

async function fetchFavoriteSongIds(userId: string): Promise<Set<string>> {
  if (!supabase) return new Set()
  const { data, error } = await supabase
    .from('gs_song_favorites')
    .select('song_id')
    .eq('user_id', userId)

  if (error) throw new Error(error.message)
  return new Set((data ?? []).map((r) => r.song_id))
}

export async function fetchSongsFromDb(userId: string): Promise<Song[]> {
  if (!supabase) return []
  const orgId = await getActiveOrganizationId(userId)
  const { data, error } = await supabase
    .from('gs_songs')
    .select(
      'id, organization_id, slug, title_ta, title_en, title_translit, language, original_key, time_signature, tags, chordpro_content',
    )
    .eq('organization_id', orgId)
    .order('title_en', { ascending: true, nullsFirst: false })

  if (error) throw new Error(error.message)
  const favorites = await fetchFavoriteSongIds(userId)
  return (data as DbSongRow[]).map((row) =>
    dbSongToApp(row, favorites.has(row.id)),
  )
}

export async function setSongFavoriteInDb(
  appSongId: string,
  userId: string,
  favorite: boolean,
): Promise<void> {
  if (!supabase) throw new Error('Not connected')
  const orgId = await getActiveOrganizationId(userId)
  const songUuid = await songUuidBySlug(orgId, appSongId)
  if (!songUuid) {
    const { data: byId } = await supabase
      .from('gs_songs')
      .select('id')
      .eq('id', appSongId)
      .maybeSingle()
    if (!byId?.id) throw new Error('Song not found')
    await applySongFavorite(userId, byId.id, favorite)
    return
  }
  await applySongFavorite(userId, songUuid, favorite)
}

async function applySongFavorite(
  userId: string,
  songUuid: string,
  favorite: boolean,
): Promise<void> {
  if (!supabase) return
  if (favorite) {
    const { error } = await supabase.from('gs_song_favorites').upsert({
      user_id: userId,
      song_id: songUuid,
    })
    if (error) throw new Error(error.message)
    return
  }
  const { error } = await supabase
    .from('gs_song_favorites')
    .delete()
    .eq('user_id', userId)
    .eq('song_id', songUuid)
  if (error) throw new Error(error.message)
}

export async function seedSongsIfEmpty(): Promise<boolean> {
  if (!supabase) return false
  const orgId = await getActiveOrganizationId()
  const { count, error: countError } = await supabase
    .from('gs_songs')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', orgId)

  if (countError) throw new Error(countError.message)
  if ((count ?? 0) > 0) return false

  const rows = sampleSongs.map((song) => ({
    organization_id: orgId,
    slug: song.id,
    title_ta: song.titleTa ?? null,
    title_en: song.titleEn ?? null,
    title_translit: song.titleTranslit ?? null,
    language: song.language,
    original_key: song.originalKey,
    time_signature: song.timeSignature,
    tags: song.tags ?? [],
    chordpro_content: song.chordproContent,
  }))

  const { error } = await supabase.from('gs_songs').insert(rows)
  if (error) throw new Error(error.message)
  return true
}

export async function insertSong(input: SongInput): Promise<Song> {
  if (!supabase) throw new Error('Not connected')
  const orgId = await getActiveOrganizationId()
  const song = inputToSong(input)
  const row = appSongToDb(song, orgId)
  const { data, error } = await supabase
    .from('gs_songs')
    .insert(row)
    .select(
      'id, organization_id, slug, title_ta, title_en, title_translit, language, original_key, time_signature, tags, chordpro_content',
    )
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Insert failed')
  return dbSongToApp(data as DbSongRow)
}

export async function updateSongInDb(
  slug: string,
  input: SongInput,
): Promise<Song> {
  if (!supabase) throw new Error('Not connected')
  const orgId = await getActiveOrganizationId()
  const uuid = await songUuidBySlug(orgId, slug)
  if (!uuid) throw new Error('Song not found')
  const song = inputToSong(input, slug)
  const patch = appSongToDb(song, orgId)

  const { data, error } = await supabase
    .from('gs_songs')
    .update({
      title_ta: patch.title_ta,
      title_en: patch.title_en,
      title_translit: patch.title_translit,
      language: patch.language,
      original_key: patch.original_key,
      time_signature: patch.time_signature,
      tags: patch.tags,
      chordpro_content: patch.chordpro_content,
      updated_at: new Date().toISOString(),
    })
    .eq('id', uuid)
    .select(
      'id, organization_id, slug, title_ta, title_en, title_translit, language, original_key, time_signature, tags, chordpro_content',
    )
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Update failed')
  return dbSongToApp(data as DbSongRow)
}

async function resolveSongUuid(
  orgId: string,
  appSongId: string,
): Promise<string | null> {
  const bySlug = await songUuidBySlug(orgId, appSongId)
  if (bySlug) return bySlug
  if (!supabase) return null
  const { data } = await supabase
    .from('gs_songs')
    .select('id')
    .eq('organization_id', orgId)
    .eq('id', appSongId)
    .maybeSingle()
  return data?.id ?? null
}

async function detachSongFromAllSetlists(
  songUuid: string,
): Promise<void> {
  if (!supabase) throw new Error('Not connected')
  const { error } = await supabase
    .from('gs_setlist_items')
    .delete()
    .eq('song_id', songUuid)
  if (error) throw new Error(error.message)
}

export async function deleteSongFromDb(slug: string): Promise<void> {
  if (!supabase) throw new Error('Not connected')
  const orgId = await getActiveOrganizationId()
  const uuid = await resolveSongUuid(orgId, slug)
  if (!uuid) throw new Error('Song not found')
  await detachSongFromAllSetlists(uuid)
  const { error } = await supabase.from('gs_songs').delete().eq('id', uuid)
  if (error) throw new Error(error.message)
}

export type DeleteSongsResult = {
  removed: string[]
  failed: Array<{ id: string; message: string }>
}

export async function deleteSongsFromDb(
  songIds: string[],
): Promise<DeleteSongsResult> {
  if (!supabase) throw new Error('Not connected')
  if (songIds.length === 0) return { removed: [], failed: [] }
  const orgId = await getActiveOrganizationId()
  const removed: string[] = []
  const failed: DeleteSongsResult['failed'] = []

  for (const id of songIds) {
    try {
      const uuid = await resolveSongUuid(orgId, id)
      if (!uuid) {
        failed.push({ id, message: 'Song not found' })
        continue
      }
      await detachSongFromAllSetlists(uuid)
      const { error } = await supabase.from('gs_songs').delete().eq('id', uuid)
      if (error) {
        failed.push({ id, message: error.message })
        continue
      }
      removed.push(id)
    } catch (e) {
      failed.push({
        id,
        message: e instanceof Error ? e.message : 'Delete failed',
      })
    }
  }

  return { removed, failed }
}

/** Map catalog ids (slug or uuid) → gs_songs.id for setlist item writes. */
export async function resolveSongUuidsBySlugs(
  orgId: string,
  slugs: string[],
): Promise<Map<string, string>> {
  if (!supabase || slugs.length === 0) return new Map()
  const unique = [...new Set(slugs)]
  const map = new Map<string, string>()

  const { data: bySlug, error } = await supabase
    .from('gs_songs')
    .select('id, slug')
    .eq('organization_id', orgId)
    .in('slug', unique)

  if (error) throw new Error(error.message)
  for (const row of bySlug ?? []) {
    if (row.slug) map.set(row.slug, row.id)
  }

  const missing = unique.filter((id) => !map.has(id))
  if (missing.length > 0) {
    const { data: byId, error: idErr } = await supabase
      .from('gs_songs')
      .select('id, slug')
      .eq('organization_id', orgId)
      .in('id', missing)
    if (idErr) throw new Error(idErr.message)
    for (const row of byId ?? []) {
      map.set(row.id, row.id)
      if (row.slug) map.set(row.slug, row.id)
    }
  }

  return map
}

export { slugifySongId }