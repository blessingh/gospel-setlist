import { useMemo } from 'react'
import {
  readSetlistNav,
  setlistSongNeighbors,
} from '../lib/setlists/setlistNavigation'
import { useSetlists } from './useSetlists'

export interface SetlistSongNavigation {
  setlistId: string
  setlistTitle: string
  index: number
  total: number
  prevId: string | null
  nextId: string | null
  shareSlug?: string
  shareFlag: boolean
}

export function useSetlistSongNavigation(
  currentSongId: string | undefined,
  setlistId: string | null,
  searchParams: URLSearchParams,
): SetlistSongNavigation | null {
  const { setlists } = useSetlists()

  return useMemo(() => {
    if (!setlistId || !currentSongId) return null

    const fromCatalog = setlists.find((s) => s.id === setlistId)
    const snapshot = readSetlistNav(setlistId)
    const songIds = fromCatalog?.songIds ?? snapshot?.songIds
    if (!songIds?.length) return null

    const neighbors = setlistSongNeighbors(songIds, currentSongId)
    if (!neighbors) return null

    const shareSlug = searchParams.get('s')?.trim() || undefined
    const shareFlag = !shareSlug && searchParams.has('share')

    return {
      setlistId,
      setlistTitle:
        fromCatalog?.title ?? snapshot?.setlistTitle ?? 'Setlist',
      shareSlug,
      shareFlag,
      ...neighbors,
    }
  }, [currentSongId, setlistId, searchParams, setlists])
}