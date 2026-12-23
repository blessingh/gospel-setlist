import { decodeHtmlEntities } from './htmlEntities.ts'

/** Letter chords incl. slash bass (/Fm), slash-lead (/Gsus4), extensions. */
const QUAL =
  '(?:m7|maj7|m|maj|min|7|9|11|13|sus\\d*|add\\d*|dim|aug|[2-6])?'

export const IMPORT_CHORD_TOKEN_RE = new RegExp(
  `/[A-G][#b]?${QUAL}(?:\\/[A-G][#b]?m?)?|[A-G][#b]?${QUAL}(?:\\/[A-G][#b]?m?)?`,
  'gi',
)

export function isSimpleBassSuffix(slashChord: string): boolean {
  const s = slashChord.startsWith('/') ? slashChord.slice(1) : slashChord
  return /^[A-G][#b]?$/.test(s)
}

/** Worship All Days: D(B) bass in parentheses. */
export function normalizeImportChordSpelling(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/\(([A-G][#b]?)\)/g, '/$1')
    .replace(/\u00a0/g, ' ')
    .trim()
}

/** Worship Together: Ab(add4) → Abadd4; keep Gb2 as one token. */
export function normalizeWtChordSymbol(raw: string): string {
  let t = normalizeImportChordSpelling(raw).replace(/\s+/g, '')
  if (!t) return ''
  t = t.replace(
    /^([A-G][#b]?)\((add|sus)(\d+)\)$/i,
    (_, root, kind, n) => `${root}${kind.toLowerCase()}${n}`,
  )
  return t
}

export function tokenizeImportChordText(
  text: string,
  baseLyricIndex: number,
): Array<{ lyricIndex: number; raw: string }> {
  const decoded = normalizeImportChordSpelling(text).replace(/\s+/g, ' ')
  const spans: Array<{ lyricIndex: number; raw: string }> = []
  IMPORT_CHORD_TOKEN_RE.lastIndex = 0
  let match = IMPORT_CHORD_TOKEN_RE.exec(decoded)
  while (match) {
    const raw = match[0]!.trim()
    if (raw) spans.push({ lyricIndex: baseLyricIndex + match.index, raw })
    match = IMPORT_CHORD_TOKEN_RE.exec(decoded)
  }
  return spans
}

export function pushImportChordSpan(
  chords: Array<{ lyricIndex: number; chord: string }>,
  raw: string,
  lyricIndex: number,
): void {
  const token = raw.trim()
  if (!token) return
  if (token.startsWith('/') && isSimpleBassSuffix(token)) {
    const prev = chords[chords.length - 1]
    if (
      prev &&
      !prev.chord.includes('/') &&
      /^[A-G][#b]?m?$/.test(prev.chord)
    ) {
      prev.chord += token
      return
    }
  }
  const display = token.startsWith('/') ? token.slice(1) : token
  if (display && /[A-G]/.test(display)) {
    chords.push({ lyricIndex, chord: display })
  }
}

/** One scraped field (sup inner, data-chord, table cell) — may hold several chords. */
export function pushImportChordsFromField(
  chords: Array<{ lyricIndex: number; chord: string }>,
  field: string,
  lyricIndex: number,
): void {
  const tokens = tokenizeImportChordText(field, lyricIndex)
  if (tokens.length === 0) {
    const single = normalizeImportChordSpelling(field).replace(/\s+/g, '')
    if (single && /[A-G\/]/.test(single)) {
      pushImportChordSpan(chords, single, lyricIndex)
    }
    return
  }
  for (const { lyricIndex: at, raw } of tokens) {
    pushImportChordSpan(chords, raw, at)
  }
}

/** Normalize a single chord cell for aligned import rows. */
export function normalizeImportChordCell(htmlOrText: string): string {
  const normalized = normalizeImportChordSpelling(htmlOrText)
  const tokens = tokenizeImportChordText(normalized, 0)
  if (tokens.length === 1) return tokens[0]!.raw
  if (tokens.length > 1) {
    return tokens.map((t) => t.raw).join(' ')
  }
  return normalized.replace(/\s+/g, '')
}