import type { Song } from '../../types/song'

export function matchesSongQuery(song: Song, q: string): boolean {
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  const hay = [
    song.titleEn,
    song.titleTa,
    song.titleTranslit,
    song.tags?.join(' '),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return hay.includes(needle)
}