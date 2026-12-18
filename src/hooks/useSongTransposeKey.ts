import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { normalizeCatalogKey } from '../lib/chords/keys'
import { getStoredSongViewKey } from '../lib/chords/songViewKeyStore'
import { resolveSetlistTeamKey } from '../lib/chords/resolveSongKeys'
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
  options?: {
    setlistTeamKey?: string | null
    inSetlistContext?: boolean
  },
) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { persistSongViewKey } = useSongViewKey(songId)
  const [viewKey, setViewKey] = useState('C')

  const urlKey = searchParams.get('key')

  useEffect(() => {
    if (!song) return
    const saved = songId ? getStoredSongViewKey(songId) : null
    setViewKey(
      viewKeyForSong(song, urlKey, saved, {
        setlistTeamKey: options?.setlistTeamKey,
        inSetlistContext: options?.inSetlistContext,
      }),
    )
  }, [
    song,
    songId,
    chartKey,
    urlKey,
    options?.setlistTeamKey,
    options?.inSetlistContext,
  ])

  const onViewKeyChange = useCallback(
    (next: string) => {
      const normalized = normalizeCatalogKey(next)
      setViewKey(normalized)
      if (songId) persistSongViewKey(normalized)
      const baseline = options?.inSetlistContext
        ? resolveSetlistTeamKey(
            options?.setlistTeamKey,
            normalizeCatalogKey(song?.originalKey || chartKey),
          )
        : normalizeCatalogKey(chartKey || song?.originalKey || 'C')
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          if (normalized === baseline) {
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
      options?.inSetlistContext,
      options?.setlistTeamKey,
      song?.originalKey,
      songId,
    ],
  )

  return { viewKey, onViewKeyChange }
}