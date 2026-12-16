/** Shared letter-chord spelling (incl. Δ maj triangles common on Tamil chord sites). */
const LETTER_QUALIFIERS =
  '(?:Δ7|Δ|m7|maj7|7|9|11|13|m|maj|min|sus\\d*|add\\d*|dim|aug)?'
const LETTER_BASS = '(?:\\/[A-G][#b♯♭]?)?'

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

export function isLetterChordToken(token: string): boolean {
  const n = normalizeChordSymbolInput(token)
  return LETTER_CHORD_LINE_RE.test(n)
}

export function isNumberChordToken(token: string): boolean {
  return NUMBER_CHORD.test(token.trim())
}

export function isChordSymbolToken(token: string): boolean {
  const t = token.trim()
  if (!t) return false
  return isNumberChordToken(t) || isLetterChordToken(t)
}