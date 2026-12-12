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
  viewKey: string,
  contentMode: ChartContentMode,
): string {
  const params = new URLSearchParams()
  params.set('key', viewKey)
  if (contentMode === 'lyrics') params.set('view', 'lyrics')
  return params.toString()
}