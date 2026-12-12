import { useCallback, useSyncExternalStore } from 'react'
import {
  getStoredSongViewKey,
  setStoredSongViewKey,
  subscribeSongViewKeys,
} from '../lib/chords/songViewKeyStore'

export function useSongViewKey(songId: string | undefined) {
  const savedViewKey = useSyncExternalStore(
    subscribeSongViewKeys,
    () => (songId ? getStoredSongViewKey(songId) : null),
    () => null,
  )

  const persistSongViewKey = useCallback(
    (viewKey: string) => {
      if (songId) setStoredSongViewKey(songId, viewKey)
    },
    [songId],
  )

  return { savedViewKey, persistSongViewKey }
}