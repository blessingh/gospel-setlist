import { formatSundayServiceDate } from '../dates/formatServiceDate'
import {
  SETLIST_SONG_SECTION_LABEL,
  groupSetlistSongsBySection,
  type SetlistSongSection,
} from './sections'
import {
  songDisplayTitle,
  type SetlistReferenceTitleLanguage,
} from './formatSetlistReference'
import type { SetlistSummary } from '../../types/setlist'
import { SUNDAY_SLOT_LABEL } from '../../types/setlist'
import type { Song } from '../../types/song'

export type { SetlistReferenceTitleLanguage }

export interface ReferenceSongRow {
  index: number
  title: string
  key: string
  note?: string
}

export interface ReferenceSectionBlock {
  section: SetlistSongSection
  label: string
  songs: ReferenceSongRow[]
}

export interface ReferenceServiceBlock {
  slot: 'first' | 'second' | 'other'
  serviceTitle: string
  sections: ReferenceSectionBlock[]
}

export interface SetlistReferenceModel {
  dateLabel: string | null
  services: ReferenceServiceBlock[]
}

function serviceSlot(
  setlist: SetlistSummary,
): ReferenceServiceBlock['slot'] {
  if (setlist.sundaySlot === 'first') return 'first'
  if (setlist.sundaySlot === 'second') return 'second'
  return 'other'
}

function serviceTitle(setlist: SetlistSummary): string {
  if (setlist.sundaySlot != null) {
    return SUNDAY_SLOT_LABEL[setlist.sundaySlot]
  }
  return setlist.title.trim()
}

export function buildSetlistReferenceModel(
  setlists: SetlistSummary[],
  getSong: (id: string) => Song | undefined,
  titleLanguage: SetlistReferenceTitleLanguage = 'ta',
): SetlistReferenceModel {
  const ordered = [...setlists].sort((a, b) => {
    if (a.sundaySlot === 'first' && b.sundaySlot === 'second') return -1
    if (a.sundaySlot === 'second' && b.sundaySlot === 'first') return 1
    return 0
  })

  const dateIso = ordered[0]?.serviceDate
  const services: ReferenceServiceBlock[] = []

  for (const setlist of ordered) {
    const songs = setlist.songIds
      .map((id) => getSong(id))
      .filter((s): s is Song => Boolean(s))

    const withId = songs.map((s) => ({ ...s, id: s.id }))
    const grouped = groupSetlistSongsBySection(
      withId,
      setlist.songSections ?? {},
    )

    let counter = 0
    const sections: ReferenceSectionBlock[] = []
    for (const { section, items } of grouped) {
      const rows: ReferenceSongRow[] = []
      for (const song of items) {
        counter += 1
        const note = setlist.songNotes?.[song.id]?.trim()
        const teamKey = setlist.songTeamKeys?.[song.id]?.trim()
        rows.push({
          index: counter,
          title: songDisplayTitle(song, titleLanguage),
          key: teamKey || song.originalKey || '—',
          note: note || undefined,
        })
      }
      if (rows.length > 0) {
        sections.push({
          section,
          label: SETLIST_SONG_SECTION_LABEL[section],
          songs: rows,
        })
      }
    }

    services.push({
      slot: serviceSlot(setlist),
      serviceTitle: serviceTitle(setlist),
      sections,
    })
  }

  return {
    dateLabel: dateIso ? formatSundayServiceDate(dateIso) : null,
    services,
  }
}