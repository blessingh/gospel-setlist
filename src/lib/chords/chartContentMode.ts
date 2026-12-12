import { songViewQueryString } from '../setlists/setlistNavigation'

/** Chords = full chart; lyrics = words only. */
export type ChartContentMode = 'chords' | 'lyrics'

export const CHART_CONTENT_MODES: ChartContentMode[] = ['chords', 'lyrics']

export const CHART_CONTENT_MODE_LABEL: Record<ChartContentMode, string> = {
  chords: 'Chords',
  lyrics: 'Lyrics',
}

export function chartContentModeFromUrlParam(
  param: string | null,
): ChartContentMode {
  return param === 'lyrics' ? 'lyrics' : 'chords'
}

export function songStageQueryString(
  viewKey: string | undefined,
  contentMode: ChartContentMode,
  setlistId?: string | null,
  share?: { shareSlug?: string | null; shareFlag?: boolean },
): string {
  return songViewQueryString({
    viewKey: viewKey || undefined,
    contentMode,
    setlistId,
    shareSlug: share?.shareSlug,
    shareFlag: share?.shareFlag,
  })
}