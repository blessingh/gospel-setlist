import type { Song } from '../../types/song'
import { resolveYourViewKey } from './resolveSongKeys'

/**
 * Transpose target: URL `?key=` → your saved key → setlist team key → chart key.
 */
export function viewKeyForSong(
  song: Song | undefined,
  urlKeyParam: string | null,
  songSavedViewKey?: string | null,
  options?: {
    setlistTeamKey?: string | null
    inSetlistContext?: boolean
  },
): string {
  if (!song) return 'C'
  return resolveYourViewKey(song, {
    urlKey: urlKeyParam,
    savedYourKey: songSavedViewKey,
    setlistTeamKey: options?.setlistTeamKey,
    inSetlistContext: options?.inSetlistContext,
  }).yourKey
}