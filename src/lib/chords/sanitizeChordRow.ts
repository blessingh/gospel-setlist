import { reflowSpacedChordLine } from './buildChordLineFromSpans'
import { isChordLine } from './chordLineDetect'
import { expandGluedChordsInLine } from './importChordSpelling'
import { normalizeWtChordSymbol } from './importChordSpelling'
import {
  isGarbageScrapeChordRow,
  repairBrokenWtChordLine,
} from './scrapeChordRow'

export { isGarbageScrapeChordRow, repairBrokenWtChordLine } from './scrapeChordRow'

/** Lowercase lyric letters mixed into broken scrape rows — not chord symbols like G or D. */
function isLyricScrapeToken(token: string): boolean {
  const raw = token.trim()
  if (/^[a-g]$/.test(raw)) return true
  if (/^em$/.test(raw)) return true
  return false
}

/** Remove lyric-letter junk from rows like `Bbm Ab a d d Gb` (broken Ab(add4) reflow). */
export function sanitizeMixedChordRow(line: string): string {
  let trimmed = line.trim()
  if (!trimmed || !isChordLine(trimmed)) return line
  if (isGarbageScrapeChordRow(trimmed)) return ''

  trimmed = repairBrokenWtChordLine(trimmed).trim()
  if (!trimmed) return line

  const tokens = expandGluedChordsInLine(trimmed)
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => normalizeWtChordSymbol(t))
  if (tokens.length < 3) return line

  const scrape = tokens.filter(isLyricScrapeToken)
  if (scrape.length === 0) return trimmed
  const kept = tokens.filter((t) => !isLyricScrapeToken(t))
  if (kept.length === 0) return trimmed
  return reflowSpacedChordLine(kept.join(' '))
}