import type { Song } from '../../types/song'
import {
  SETLIST_SONG_SECTIONS,
  normalizeSetlistSongSection,
  type SetlistSongSection,
} from './sections'

export type SetlistDisplayRow =
  | { kind: 'single'; songIds: [string] }
  | { kind: 'medley'; medleyId: string; songIds: string[] }

export function buildSetlistDisplayRows(
  songIds: string[],
  songMedleyIds: Record<string, string | undefined> = {},
): SetlistDisplayRow[] {
  const rows: SetlistDisplayRow[] = []
  for (const id of songIds) {
    const medleyId = songMedleyIds[id]?.trim()
    const last = rows[rows.length - 1]
    if (
      medleyId &&
      last?.kind === 'medley' &&
      last.medleyId === medleyId
    ) {
      last.songIds.push(id)
      continue
    }
    if (medleyId) {
      rows.push({ kind: 'medley', medleyId, songIds: [id] })
    } else {
      rows.push({ kind: 'single', songIds: [id] })
    }
  }
  return rows
}

export function flattenSetlistDisplayRows(rows: SetlistDisplayRow[]): string[] {
  return rows.flatMap((r) => r.songIds)
}

export function songTitleForList(song: Song | undefined): string {
  if (!song) return 'Song'
  return (
    song.titleTa?.trim() ||
    song.titleEn?.trim() ||
    song.titleTranslit?.trim() ||
    'Song'
  )
}

export function formatMedleyTitle(
  songIds: string[],
  getSong: (id: string) => Song | undefined,
  titleForSong: (song: Song | undefined) => string = songTitleForList,
): string {
  return songIds.map((id) => titleForSong(getSong(id))).join(' / ')
}

/** One key when all match; otherwise unique keys in order without repeats. */
export function formatMedleyKeys(keys: string[]): string {
  const normalized = keys.map((k) => k.trim()).filter(Boolean)
  if (normalized.length === 0) return '—'
  const first = normalized[0]!
  if (normalized.every((k) => k === first)) return first
  const unique: string[] = []
  for (const k of normalized) {
    if (unique[unique.length - 1] !== k) unique.push(k)
  }
  return unique.join(' / ')
}

/** True when row indices form a contiguous run (for combine). */
export function areRowIndicesConsecutive(indices: number[]): boolean {
  if (indices.length < 2) return false
  const sorted = [...indices].sort((a, b) => a - b)
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] !== sorted[i - 1]! + 1) return false
  }
  return true
}

export function groupDisplayRowsBySection<TRow extends { songIds: string[] }>(
  rows: TRow[],
  songSections: Record<string, SetlistSongSection>,
): Array<{ section: SetlistSongSection; rows: TRow[] }> {
  const buckets = new Map<SetlistSongSection, TRow[]>()
  for (const sec of SETLIST_SONG_SECTIONS) {
    buckets.set(sec, [])
  }
  for (const row of rows) {
    const firstId = row.songIds[0]
    const sec = normalizeSetlistSongSection(
      firstId ? songSections[firstId] : undefined,
    )
    buckets.get(sec)!.push(row)
  }
  return SETLIST_SONG_SECTIONS.filter(
    (section) => buckets.get(section)!.length > 0,
  ).map((section) => ({
    section,
    rows: buckets.get(section)!,
  }))
}