import { formatSundayServiceDate } from '../dates/formatServiceDate'
import {
  buildSetlistDisplayRows,
  formatMedleyKeys,
  formatMedleyTitle,
} from './medley'
import { SETLIST_SONG_NOTES_ENABLED } from './setlistSongNotesFeature'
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
    const displayRows = buildSetlistDisplayRows(
      setlist.songIds,
      setlist.songMedleyIds ?? {},
    )
    const rowModels = displayRows.map((row) => ({
      id: row.songIds[0]!,
      songIds: row.songIds,
      songs: row.songIds
        .map((id) => getSong(id))
        .filter((s): s is Song => Boolean(s)),
    }))
    const withId = rowModels.map((r) => ({ ...r, id: r.id }))
    const grouped = groupSetlistSongsBySection(
      withId,
      setlist.songSections ?? {},
    )

    let counter = 0
    const sections: ReferenceSectionBlock[] = []
    for (const { section, items } of grouped) {
      const rows: ReferenceSongRow[] = []
      for (const row of items) {
        counter += 1
        const title =
          row.songs.length > 1
            ? formatMedleyTitle(row.songIds, getSong, (song) =>
                song ? songDisplayTitle(song, titleLanguage) : 'Song',
              )
            : row.songs[0]
              ? songDisplayTitle(row.songs[0], titleLanguage)
              : '—'
        const keys = formatMedleyKeys(
          row.songs.map((song) => {
            const teamKey = setlist.songTeamKeys?.[song.id]?.trim()
            return teamKey || song.originalKey || '—'
          }),
        )
        const noteParts = SETLIST_SONG_NOTES_ENABLED
          ? row.songIds
              .map((id) => setlist.songNotes?.[id]?.trim())
              .filter(Boolean)
          : []
        rows.push({
          index: counter,
          title,
          key: keys,
          note: noteParts.length ? noteParts.join(' · ') : undefined,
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