import { normalizeCatalogKey, viewKeyFromUrlParam } from './keys'
import { resolveSongChartForDisplay } from './transposeChartContent'
import type { Song } from '../../types/song'

/**
 * Transpose target: URL `?key=` → per-song saved transpose → chart original key.
 * (Global profile “my key” does not override until you transpose on this song.)
 */
export function viewKeyForSong(
  song: Song | undefined,
  urlKeyParam: string | null,
  songSavedViewKey?: string | null,
): string {
  if (!song) {
    return 'C'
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
  return normalizeCatalogKey(chartKey || song.originalKey || 'C')
}