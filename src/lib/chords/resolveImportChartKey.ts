import {
  normalizeCatalogKey,
  SONG_CATALOG_KEYS,
} from './keys'
import { isChordLine } from './chordLineDetect'
import { CHORD_TOKEN_IN_LINE_RE } from './chordSymbols'
import { normalizeImportKeyLabel } from './normalizeImportKeyLabel'
import { inferImportChartKey } from './transposeChartContent'

const CATALOG_SET = new Set<string>(SONG_CATALOG_KEYS)

function isCatalogKey(key: string): boolean {
  return CATALOG_SET.has(normalizeCatalogKey(key))
}

/** First lines that are only a key label (e.g. `Bm` on its own row). */
export function parseStandaloneChartKeyLine(chart: string): string | null {
  const lines = chart.replace(/\r\n/g, '\n').split('\n')
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const trimmed = lines[i]!.trim()
    if (!trimmed) continue
    if (/^(intro|verse|chorus|bridge|outro|pre-?chorus)\b/i.test(trimmed)) {
      continue
    }

    if (/^[A-G][#b♯♭]?(?:maj|min)?$/i.test(trimmed)) {
      const norm = normalizeCatalogKey(
        trimmed.replace(/maj$/i, '').replace(/min$/i, 'm'),
      )
      if (isCatalogKey(norm)) return norm
    }

    if (isChordLine(trimmed)) {
      const tokenRe = new RegExp(CHORD_TOKEN_IN_LINE_RE.source, 'gi')
      const tokens = [...trimmed.matchAll(tokenRe)].map((m) => m[0])
      if (tokens.length === 1 && isCatalogKey(tokens[0]!)) {
        return normalizeCatalogKey(tokens[0]!)
      }
    }

    if (/[\u0B80-\u0BFF]/.test(trimmed) || /[a-z]/i.test(trimmed)) {
      break
    }
  }
  return null
}

/**
 * Pick original key for imports: standalone key row → reported metadata → chord inference.
 */
export function resolveImportChartKey(
  rawChart: string,
  reportedKey?: string,
): string {
  const chart = rawChart.replace(/\r\n/g, '\n').trim()
  const fromLine = parseStandaloneChartKeyLine(chart)
  if (fromLine) return fromLine

  const reported = normalizeImportKeyLabel(reportedKey ?? '')
  const reportedCatalog =
    reported && isCatalogKey(reported) ? normalizeCatalogKey(reported) : null

  const inferred = inferImportChartKey(chart)
  const inferredCatalog =
    inferred && isCatalogKey(inferred) ? normalizeCatalogKey(inferred) : null

  if (reportedCatalog && reportedCatalog !== 'C') {
    if (
      inferredCatalog &&
      inferredCatalog.endsWith('m') &&
      !reportedCatalog.endsWith('m') &&
      inferredCatalog.slice(0, -1) === reportedCatalog
    ) {
      return inferredCatalog
    }
    return reportedCatalog
  }

  if (inferredCatalog) return inferredCatalog
  if (reportedCatalog) return reportedCatalog
  return 'C'
}