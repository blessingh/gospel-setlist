export type ChartContentMode = 'both' | 'chords' | 'lyrics'

export const CHART_CONTENT_MODES: ChartContentMode[] = [
  'both',
  'chords',
  'lyrics',
]

export const CHART_CONTENT_MODE_LABEL: Record<ChartContentMode, string> = {
  both: 'Both',
  chords: 'Chords',
  lyrics: 'Lyrics',
}