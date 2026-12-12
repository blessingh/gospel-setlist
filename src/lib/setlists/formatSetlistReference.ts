import { formatSundayServiceDate } from '../dates/formatServiceDate'
import {
  SETLIST_SONG_SECTION_LABEL,
  groupSetlistSongsBySection,
} from './sections'
import type { SetlistSummary } from '../../types/setlist'
import { SUNDAY_SLOT_LABEL } from '../../types/setlist'
import type { Song } from '../../types/song'

export function songDisplayTitle(song: Song): string {
  return (
    song.titleTa?.trim() ||
    song.titleEn?.trim() ||
    song.titleTranslit?.trim() ||
    'Untitled'
  )
}

export function findSundaySiblingSetlist(
  setlists: SetlistSummary[],
  current: SetlistSummary,
): SetlistSummary | null {
  if (current.kind !== 'sunday' || !current.serviceDate) return null
  const match = setlists.find(
    (s) =>
      s.id !== current.id &&
      s.kind === 'sunday' &&
      s.serviceDate === current.serviceDate &&
      s.sundaySlot &&
      current.sundaySlot &&
      s.sundaySlot !== current.sundaySlot,
  )
  return match ?? null
}

function formatOneSetlist(
  setlist: SetlistSummary,
  getSong: (id: string) => Song | undefined,
): string[] {
  const lines: string[] = []
  const heading =
    setlist.sundaySlot != null
      ? SUNDAY_SLOT_LABEL[setlist.sundaySlot].toUpperCase()
      : setlist.title.trim().toUpperCase()
  lines.push(heading)
  lines.push('—'.repeat(Math.min(heading.length, 28)))

  const songs = setlist.songIds
    .map((id) => getSong(id))
    .filter((s): s is Song => Boolean(s))

  if (songs.length === 0) {
    lines.push('(no songs yet)')
    return lines
  }

  const withId = songs.map((song) => ({
    ...song,
    id: song.id,
  }))
  const grouped = groupSetlistSongsBySection(withId, setlist.songSections ?? {})

  let counter = 0
  for (const { section, items } of grouped) {
    lines.push('')
    lines.push(SETLIST_SONG_SECTION_LABEL[section])
    for (const song of items) {
      counter += 1
      const note = setlist.songNotes?.[song.id]?.trim()
      const key = song.originalKey || '—'
      let line = `${counter}. ${songDisplayTitle(song)} — ${key}`
      if (note) line += ` (${note})`
      lines.push(line)
    }
  }

  return lines
}

export function formatSetlistsReferenceText(
  setlists: SetlistSummary[],
  getSong: (id: string) => Song | undefined,
): string {
  const ordered = [...setlists].sort((a, b) => {
    if (a.sundaySlot === 'first' && b.sundaySlot === 'second') return -1
    if (a.sundaySlot === 'second' && b.sundaySlot === 'first') return 1
    return 0
  })

  const parts: string[] = []
  const dateIso = ordered[0]?.serviceDate
  if (dateIso) {
    parts.push(`Sunday · ${formatSundayServiceDate(dateIso)}`)
    parts.push('')
  }

  ordered.forEach((setlist, i) => {
    if (i > 0) parts.push('')
    parts.push(...formatOneSetlist(setlist, getSong))
  })

  return parts.join('\n').trim()
}

export function setlistsForReferenceShare(
  current: SetlistSummary,
  sibling: SetlistSummary | null,
  includeBoth: boolean,
): SetlistSummary[] {
  if (includeBoth && sibling) {
    return [current, sibling]
  }
  return [current]
}