/** Chords = full chart; lyrics = words only. */
export type ChartContentMode = 'chords' | 'lyrics'

export const CHART_CONTENT_MODES: ChartContentMode[] = ['chords', 'lyrics']

export const CHART_CONTENT_MODE_LABEL: Record<ChartContentMode, string> = {
  chords: 'Chords',
  lyrics: 'Lyrics',
}