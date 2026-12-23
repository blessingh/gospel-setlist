import { normalizeImportChordSpelling, repairChordToken } from './importChordSpelling'

/** Shared letter-chord spelling (incl. Δ maj triangles common on Tamil chord sites). */
const LETTER_QUALIFIERS =
  '(?:Δ7|Δ|m7|maj7|7|9|11|13|maj|min|m|sus\\d*|add\\d*|dim|aug|[2-6])?'
const LETTER_BASS = '(?:\\/[A-G][#b♯♭]?m?)?'

export const LETTER_CHORD_LINE_RE = new RegExp(
  `^[A-G][#b♯♭]?${LETTER_QUALIFIERS}${LETTER_BASS}$`,
  'i',
)

export const CHORD_TOKEN_IN_LINE_RE = new RegExp(
  `[#b]?\\d+(?:m|maj|min|sus\\d*|add\\d*|dim|aug)?(?:\\/[#b]?\\d+)?|[A-G][#b♯♭]?${LETTER_QUALIFIERS}${LETTER_BASS}`,
  'gi',
)

const NUMBER_CHORD =
  /^[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?$/i

/** Normalize symbols ChordSheetJS parses reliably. */
export function normalizeChordSymbolInput(token: string): string {
  return token
    .trim()
    .replace(/Δ7/g, 'maj7')
    .replace(/Δ/g, 'maj')
    .replace(/^([A-G][#b♯♭]?)A7(\/|$)/i, '$1maj7$2')
}

/** Tamil / Indic — not a spaced chord row. */
export function lineContainsLyricScript(line: string): boolean {
  return /[\u0B80-\u0BFF\u0900-\u097F\u0C80-\u0CFF]/.test(line)
}

const SLASH_LEAD_CHORD_RE =
  /^\/[A-G][#b♯♭]?(?:Δ7|Δ|m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?m?)?$/i

export function isLetterChordToken(token: string): boolean {
  const n = normalizeChordSymbolInput(token)
  if (SLASH_LEAD_CHORD_RE.test(n)) return true
  return LETTER_CHORD_LINE_RE.test(n)
}

export function isNumberChordToken(token: string): boolean {
  return NUMBER_CHORD.test(token.trim())
}

export function isChordSymbolToken(token: string): boolean {
  const t = repairChordToken(normalizeImportChordSpelling(token))
  if (!t) return false
  if (/^\([A-G][#b♯♭]?\)$/i.test(t)) return true
  const glued = t.match(/^([A-G][#b♯♭]?m)(D7|C7|G7|A7|B7|E7|F7)$/i)
  if (glued) {
    return (
      isLetterChordToken(glued[1]!) && isLetterChordToken(glued[2]!)
    )
  }
  return isNumberChordToken(t) || isLetterChordToken(t)
}