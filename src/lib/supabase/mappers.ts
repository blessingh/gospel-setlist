import { normalizeServiceDate } from '../dates/calendarDate'
import type { SetlistSongSection } from '../setlists/sections'
import type { Song, SongLanguage } from '../../types/song'
import type {
  SetlistKind,
  SetlistScope,
  SetlistSummary,
  SundayServiceSlot,
} from '../../types/setlist'

export interface DbSongRow {
  id: string
  organization_id: string
  slug: string | null
  title_ta: string | null
  title_en: string | null
  title_translit: string | null
  language: SongLanguage
  original_key: string
  time_signature: string
  tags: string[] | null
  chordpro_content: string
}

export interface DbSetlistRow {
  id: string
  organization_id: string
  title: string
  service_date: string | null
  notes: string | null
  is_shared: boolean
  owner_user_id: string | null
  kind: SetlistKind
  sunday_slot: SundayServiceSlot | null
  share_enabled: boolean
  scope: SetlistScope
  legacy_id: string | null
  share_slug: string | null
}

export interface DbSetlistItemRow {
  setlist_id: string
  song_id: string
  position: number
  notes?: string | null
  section?: string | null
  team_key?: string | null
  medley_id?: string | null
}

export type SetlistSongsPayload = {
  songIds: string[]
  songNotes: Record<string, string>
  songSections: Record<string, SetlistSongSection>
  songTeamKeys: Record<string, string>
  songMedleyIds: Record<string, string>
}

export function dbSongToApp(row: DbSongRow, isFavorite = false): Song {
  return {
    id: row.slug ?? row.id,
    titleTa: row.title_ta ?? undefined,
    titleEn: row.title_en ?? undefined,
    titleTranslit: row.title_translit ?? undefined,
    language: row.language,
    originalKey: row.original_key,
    timeSignature: row.time_signature,
    tags: row.tags ?? [],
    chordproContent: row.chordpro_content ?? '',
    isFavorite,
  }
}

export function appSongToDb(
  song: Song,
  organizationId: string,
  userId?: string,
): Omit<DbSongRow, 'id'> & { id?: string } {
  return {
    organization_id: organizationId,
    slug: song.id,
    title_ta: song.titleTa ?? null,
    title_en: song.titleEn ?? null,
    title_translit: song.titleTranslit ?? null,
    language: song.language,
    original_key: song.originalKey,
    time_signature: song.timeSignature,
    tags: song.tags ?? [],
    chordpro_content: song.chordproContent,
    ...(userId ? {} : {}),
  }
}

export function dbSetlistToApp(
  row: DbSetlistRow,
  songs: SetlistSongsPayload | string[],
  isFavorite: boolean,
  org?: { slug: string; name: string },
): SetlistSummary {
  const id = row.legacy_id ?? row.id
  const songIds = Array.isArray(songs) ? songs : songs.songIds
  const songNotes = Array.isArray(songs) ? {} : songs.songNotes
  const songSections = Array.isArray(songs) ? {} : songs.songSections
  const songTeamKeys = Array.isArray(songs) ? {} : songs.songTeamKeys
  const songMedleyIds = Array.isArray(songs) ? {} : songs.songMedleyIds
  return {
    id,
    title: row.title,
    serviceDate: normalizeServiceDate(row.service_date),
    kind: row.kind,
    sundaySlot: row.sunday_slot ?? undefined,
    notes: row.notes ?? undefined,
    scope: row.scope,
    isFavorite,
    songCount: songIds.length,
    songIds,
    songNotes,
    songSections,
    songTeamKeys,
    songMedleyIds,
    shareSlug: row.share_slug ?? undefined,
    shareEnabled: row.share_enabled,
    ownerUserId: row.owner_user_id ?? undefined,
    organizationId: row.organization_id,
    organizationSlug: org?.slug,
    organizationName: org?.name,
  }
}