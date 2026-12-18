import type { ChartContentMode } from '../chords/chartContentMode'
import type { SetlistSummary } from '../../types/setlist'
import { buildStagePerformPath } from './stageNavigation'

export function firstSetlistStagePath(
  setlist: Pick<SetlistSummary, 'songIds'>,
  options: {
    setlistId: string
    shareSlug?: string | null
    shareFlag?: boolean
    contentMode?: ChartContentMode
  },
): string | null {
  const firstId = setlist.songIds[0]
  if (!firstId) return null
  return buildStagePerformPath(
    firstId,
    {
      setlistId: options.setlistId,
      shareSlug: options.shareSlug ?? undefined,
      shareFlag: options.shareFlag ?? false,
    },
    options.contentMode ?? 'chords',
  )
}