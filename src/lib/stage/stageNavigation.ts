import type { ChartContentMode } from '../chords/chartContentMode'
import type { SetlistSongNavigation } from '../../hooks/useSetlistSongNavigation'
import { songViewQueryString } from '../setlists/setlistNavigation'

export function buildStagePerformPath(
  targetSongId: string,
  nav: Pick<
    SetlistSongNavigation,
    'setlistId' | 'shareSlug' | 'shareFlag'
  >,
  contentMode: ChartContentMode,
): string {
  const q = songViewQueryString({
    contentMode,
    setlistId: nav.setlistId,
    shareSlug: nav.shareSlug,
    shareFlag: nav.shareFlag,
  })
  return `/perform/${targetSongId}?${q}`
}

export function isStageTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return true
  return target.isContentEditable
}