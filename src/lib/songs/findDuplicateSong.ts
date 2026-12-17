import type { Song } from '../../types/song'
import type { SongInput } from './catalog'
import { normalizeForSearch } from './normalizeForSearch'

function normalizeTitle(value: string | undefined): string {
  if (!value?.trim()) return ''
  return normalizeForSearch(value)
}

function titlesEqual(a: string | undefined, b: string | undefined): boolean {
  const left = normalizeTitle(a)
  const right = normalizeTitle(b)
  if (!left || !right) return false
  return left === right
}

/** First catalog entry that matches Tamil or English title (case- and space-normalized). */
export function findDuplicateSong(
  catalog: Song[],
  input: Pick<SongInput, 'titleTa' | 'titleEn'>,
  excludeSongId?: string,
): Song | undefined {
  const titleTa = input.titleTa?.trim()
  const titleEn = input.titleEn?.trim()

  return catalog.find((song) => {
    if (excludeSongId && song.id === excludeSongId) return false

    if (titleTa && titlesEqual(titleTa, song.titleTa)) return true
    if (titleEn && titlesEqual(titleEn, song.titleEn)) return true
    if (titleEn && titlesEqual(titleEn, song.titleTranslit)) return true
    if (titleTa && titlesEqual(titleTa, song.titleEn)) return true

    return false
  })
}

export function duplicateSongLabel(song: Song): string {
  return song.titleTa ?? song.titleEn ?? song.titleTranslit ?? 'Untitled'
}