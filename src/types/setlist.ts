import type { SetlistSongSection } from '../lib/setlists/sections'

export type { SetlistSongSection } from '../lib/setlists/sections'

export type SetlistScope = 'shared' | 'personal'

/** Standard Sunday morning: two services */
export type SundayServiceSlot = 'first' | 'second'

export type SetlistKind = 'sunday' | 'general'

export interface SetlistSummary {
  id: string
  title: string
  serviceDate: string | null
  kind: SetlistKind
  /** Set for kind === 'sunday' */
  sundaySlot?: SundayServiceSlot
  notes?: string
  scope: SetlistScope
  isFavorite: boolean
  songCount: number
  songIds: string[]
  /** Setlist-specific note per song (e.g. key change, repeat). Key = song id. */
  songNotes: Record<string, string>
  /** Team/setlist key per song (`team_key`); empty → use song original. Key = song id. */
  songTeamKeys: Record<string, string>
  /** Medley group id per song; consecutive same id → one list row. Key = song id. */
  songMedleyIds: Record<string, string>
  /** Worship / offering / communion. Key = song id. Defaults to worship when missing. */
  songSections: Record<string, SetlistSongSection>
  shareSlug?: string
  /** Personal lists can opt in to link sharing */
  shareEnabled: boolean
  /** Creator (Supabase user id) when loaded from database */
  ownerUserId?: string
  organizationId?: string
  organizationSlug?: string
  organizationName?: string
}

export type SetlistTab = 'upcoming' | 'past' | 'favorites' | 'mine' | 'shared'

export const SUNDAY_SLOT_LABEL: Record<SundayServiceSlot, string> = {
  first: '1st service',
  second: '2nd service',
}