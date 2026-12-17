import type { Song, SongLanguage } from '../../types/song'
import { romanizeTamilTitle } from '../tamil/romanizeTamilTitle'
import { normalizeForSearch } from './normalizeForSearch'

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

function searchHaystacks(song: Song): string[] {
  const stacks: string[] = []
  const push = (value: string | undefined) => {
    const normalized = value?.trim() ? normalizeForSearch(value) : ''
    if (normalized) stacks.push(normalized)
  }

  push(song.titleEn)
  push(song.titleTa)
  push(song.titleTranslit)
  if (song.tags?.length) push(song.tags.join(' '))

  if (song.titleTa?.trim()) {
    try {
      push(romanizeTamilTitle(song.titleTa))
    } catch {
      /* romanization optional */
    }
  }

  return stacks
}

function queryNeedles(q: string): string[] {
  const trimmed = q.trim()
  if (!trimmed) return []

  const needles = new Set<string>()
  const primary = normalizeForSearch(trimmed)
  if (primary) needles.add(primary)

  if (/[\u0B80-\u0BFF]/.test(trimmed)) {
    try {
      const romanized = normalizeForSearch(romanizeTamilTitle(trimmed))
      if (romanized) needles.add(romanized)
    } catch {
      /* ignore */
    }
  }

  return [...needles]
}

/** Case-insensitive substring match on any title field (including middle of words). */
export function matchesSongQuery(song: Song, q: string): boolean {
  const needles = queryNeedles(q)
  if (needles.length === 0) return true

  const haystacks = searchHaystacks(song)
  return needles.some((needle) =>
    haystacks.some((hay) => hay.includes(needle)),
  )
}