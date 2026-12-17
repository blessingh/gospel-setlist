import type { Song, SongLanguage } from '../../types/song'

export type SongLanguageFilter = SongLanguage | 'all'

/**
 * Library language filter (not the same as stored `song.language`).
 * - all: every song
 * - ta / en: songs in that language, plus bilingual (`both`) entries
 * - both: only songs tagged bilingual (Tamil + English titles)
 */
export function matchesSongLanguageFilter(
  song: Song,
  filter: SongLanguageFilter,
): boolean {
  if (filter === 'all') return true
  if (filter === 'both') return song.language === 'both'
  if (filter === 'ta') {
    return song.language === 'ta' || song.language === 'both'
  }
  if (filter === 'en') {
    return song.language === 'en' || song.language === 'both'
  }
  return true
}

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