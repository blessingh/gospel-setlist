import { viewKeyFromUrlParam } from './keys'
import { resolveSongChartForDisplay } from './transposeChartContent'
import type { Song } from '../../types/song'

/**
 * Transpose target for this chart: URL → this song’s last key → global default.
 */
export function viewKeyForSong(
  song: Song | undefined,
  urlKeyParam: string | null,
  userPreferredKey: string,
  songSavedViewKey?: string | null,
): string {
  if (!song) {
    return userPreferredKey
  }
  const { chartKey } = resolveSongChartForDisplay(
    song.chordproContent ?? '',
    song.originalKey,
  )
  if (urlKeyParam?.trim()) {
    return viewKeyFromUrlParam(urlKeyParam, chartKey, null)
  }
  if (songSavedViewKey?.trim()) {
    return songSavedViewKey.trim()
  }
  return viewKeyFromUrlParam(null, chartKey, userPreferredKey)
}