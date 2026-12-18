import type { ChartContentMode } from '../chords/chartContentMode'

const STORAGE_PREFIX = 'gs-setlist-nav:'

export interface SetlistNavSnapshot {
  setlistId: string
  songIds: string[]
  setlistTitle?: string
  songTeamKeys?: Record<string, string>
}

export function rememberSetlistNav(snapshot: SetlistNavSnapshot): void {
  try {
    sessionStorage.setItem(
      STORAGE_PREFIX + snapshot.setlistId,
      JSON.stringify(snapshot),
    )
  } catch {
    /* ignore quota / private mode */
  }
}

export function readSetlistNav(setlistId: string): SetlistNavSnapshot | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + setlistId)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SetlistNavSnapshot
    if (parsed?.setlistId !== setlistId || !Array.isArray(parsed.songIds)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function setlistSongNeighbors(
  songIds: string[],
  currentSongId: string,
): {
  index: number
  total: number
  prevId: string | null
  nextId: string | null
} | null {
  const index = songIds.indexOf(currentSongId)
  if (index < 0) return null
  return {
    index,
    total: songIds.length,
    prevId: index > 0 ? songIds[index - 1]! : null,
    nextId: index < songIds.length - 1 ? songIds[index + 1]! : null,
  }
}

export interface SongViewQueryOptions {
  /** Omitted when unset — song/stage page uses each chart’s original key. */
  viewKey?: string
  contentMode: ChartContentMode
  setlistId?: string | null
  shareSlug?: string | null
  shareFlag?: boolean
}

export function songViewQueryString(options: SongViewQueryOptions): string {
  const params = new URLSearchParams()
  if (options.viewKey) {
    params.set('key', options.viewKey)
  }
  if (options.contentMode === 'lyrics') params.set('view', 'lyrics')
  if (options.setlistId) params.set('setlist', options.setlistId)
  if (options.shareSlug) params.set('s', options.shareSlug)
  else if (options.shareFlag) params.set('share', '1')
  return params.toString()
}

export function setlistOnlyQueryString(
  setlistId: string,
  shareSlug?: string | null,
  shareFlag?: boolean,
): string {
  const params = new URLSearchParams()
  params.set('setlist', setlistId)
  if (shareSlug) params.set('s', shareSlug)
  else if (shareFlag) params.set('share', '1')
  return params.toString()
}

export function setlistDetailPath(
  setlistId: string,
  shareSlug?: string | null,
  shareFlag?: boolean,
): string {
  if (shareSlug) {
    return `/setlists/${setlistId}?s=${encodeURIComponent(shareSlug)}`
  }
  if (shareFlag) {
    return `/setlists/${setlistId}?share=1`
  }
  return `/setlists/${setlistId}`
}