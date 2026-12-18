import { useMemo } from 'react'
import { readSetlistNav } from '../lib/setlists/setlistNavigation'
import { useSetlists } from './useSetlists'

/** Per-song team key from the active setlist (`team_key` column), if any. */
export function useSetlistTeamKey(
  setlistId: string | null | undefined,
  songId: string | undefined,
): string | undefined {
  const { setlists } = useSetlists()
  return useMemo(() => {
    if (!setlistId || !songId) return undefined
    const setlist = setlists.find((s) => s.id === setlistId)
    const fromCatalog = setlist?.songTeamKeys?.[songId]?.trim()
    if (fromCatalog) return fromCatalog
    const snap = readSetlistNav(setlistId)
    const fromSnap = snap?.songTeamKeys?.[songId]?.trim()
    return fromSnap || undefined
  }, [setlistId, setlists, songId])
}