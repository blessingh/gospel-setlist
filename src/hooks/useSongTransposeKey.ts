import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { normalizeCatalogKey } from '../lib/chords/keys'
import { getStoredSongViewKey } from '../lib/chords/songViewKeyStore'
import { viewKeyForSong } from '../lib/chords/viewKeyForSong'
import type { Song } from '../types/song'
import { useSongViewKey } from './useSongViewKey'

/**
 * Transpose key for song + stage views. User changes update localStorage and `?key=`
 * so URL param does not override the dropdown on the next render.
 */
export function useSongTransposeKey(
  song: Song | undefined,
  songId: string | undefined,
  chartKey: string,
) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { persistSongViewKey } = useSongViewKey(songId)
  const [viewKey, setViewKey] = useState('C')

  const urlKey = searchParams.get('key')

  useEffect(() => {
    if (!song) return
    const saved = songId ? getStoredSongViewKey(songId) : null
    setViewKey(viewKeyForSong(song, urlKey, saved))
  }, [song, songId, chartKey, urlKey])

  const onViewKeyChange = useCallback(
    (next: string) => {
      const normalized = normalizeCatalogKey(next)
      setViewKey(normalized)
      if (songId) persistSongViewKey(normalized)
      const original = normalizeCatalogKey(
        chartKey || song?.originalKey || 'C',
      )
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          if (normalized === original) {
            params.delete('key')
          } else {
            params.set('key', normalized)
          }
          return params
        },
        { replace: true },
      )
    },
    [
      chartKey,
      persistSongViewKey,
      setSearchParams,
      song?.originalKey,
      songId,
    ],
  )

  return { viewKey, onViewKeyChange }
}