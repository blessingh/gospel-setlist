import type { Song } from '../../types/song'
import { normalizeCatalogKey, viewKeyFromUrlParam } from './keys'
import { resolveSongChartForDisplay } from './transposeChartContent'

export interface ResolvedSongKeys {
  /** Song metadata / catalog */
  originalKey: string
  /** Chart symbols written in (may match original) */
  chartKey: string
  /** Team key for this setlist row; defaults to chart key */
  setlistKey: string
  /** Musician transpose target (your key) */
  yourKey: string
}

function baseChartKey(song: Song): string {
  const { chartKey } = resolveSongChartForDisplay(
    song.chordproContent ?? '',
    song.originalKey,
  )
  return normalizeCatalogKey(chartKey || song.originalKey || 'C')
}

export function resolveSetlistTeamKey(
  teamKey: string | null | undefined,
  chartKey: string,
): string {
  const base = normalizeCatalogKey(chartKey)
  const raw = teamKey?.trim()
  if (!raw) return base
  return normalizeCatalogKey(viewKeyFromUrlParam(raw, base, null))
}

/**
 * Display transpose: URL → saved (your key) → setlist key (in setlist) → chart.
 */
export function resolveYourViewKey(
  song: Song,
  options: {
    urlKey?: string | null
    savedYourKey?: string | null
    setlistTeamKey?: string | null
    inSetlistContext?: boolean
  },
): ResolvedSongKeys {
  const originalKey = normalizeCatalogKey(song.originalKey || 'C')
  const chartKey = baseChartKey(song)
  const setlistKey = options.inSetlistContext
    ? resolveSetlistTeamKey(options.setlistTeamKey, originalKey)
    : chartKey

  let yourKey = setlistKey
  if (options.savedYourKey?.trim()) {
    yourKey = normalizeCatalogKey(
      viewKeyFromUrlParam(options.savedYourKey, chartKey, null),
    )
  }
  if (options.urlKey?.trim()) {
    yourKey = viewKeyFromUrlParam(options.urlKey, chartKey, null)
  }

  return { originalKey, chartKey, setlistKey, yourKey }
}