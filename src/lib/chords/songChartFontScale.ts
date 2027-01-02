import { storageKey } from '../branding'

const STORAGE_KEY = storageKey('song-chart-font-scale')

export const SONG_CHART_FONT_SCALE_MIN = 0.85
export const SONG_CHART_FONT_SCALE_MAX = 1.45
export const SONG_CHART_FONT_SCALE_STEP = 0.05
export const SONG_CHART_FONT_SCALE_DEFAULT = 1

export function clampSongChartFontScale(scale: number): number {
  return Math.min(
    SONG_CHART_FONT_SCALE_MAX,
    Math.max(SONG_CHART_FONT_SCALE_MIN, scale),
  )
}

export function readSongChartFontScale(): number {
  if (typeof localStorage === 'undefined') return SONG_CHART_FONT_SCALE_DEFAULT
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw == null) return SONG_CHART_FONT_SCALE_DEFAULT
    const n = Number(raw)
    if (!Number.isFinite(n)) return SONG_CHART_FONT_SCALE_DEFAULT
    return clampSongChartFontScale(n)
  } catch {
    return SONG_CHART_FONT_SCALE_DEFAULT
  }
}

export function writeSongChartFontScale(scale: number): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, String(clampSongChartFontScale(scale)))
  } catch {
    /* quota / private mode */
  }
}

export function stepSongChartFontScale(
  current: number,
  direction: 'up' | 'down',
): number {
  const delta =
    direction === 'up'
      ? SONG_CHART_FONT_SCALE_STEP
      : -SONG_CHART_FONT_SCALE_STEP
  return clampSongChartFontScale(
    Math.round((current + delta) * 100) / 100,
  )
}