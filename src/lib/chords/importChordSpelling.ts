/** Match edge import-chord-url chord spelling normalization (client-side). */

export function normalizeImportChordSpelling(raw: string): string {
  return raw
    .replace(/&amp;nbsp;?/gi, ' ')
    .replace(/&nbsp;?/gi, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\(([A-G][#b♯♭]?)\)/g, '/$1')
    .trim()
}

export function normalizeChordRowToken(token: string): string {
  return normalizeImportChordSpelling(token)
}

/** Site/OCR glitches before chord recognition (display + isChordLine). */
export function repairChordToken(token: string): string {
  const t = normalizeChordRowToken(token)
  if (/^FEm\/D$/i.test(t)) return 'Fm/Em'
  if (/^FE([A-G][#b♯♭]?m?)$/i.test(t)) return `Fm/${t.slice(2)}`
  return t
}

/** Glued chords on one token (DmD7) → parts for recognition. */
export function splitGluedChordToken(token: string): string[] | null {
  const t = repairChordToken(token)
  const minorExt = t.match(
    /^([A-G][#b♯♭]?m)(D7|C7|G7|A7|B7|E7|F7|m7|maj7|7)$/i,
  )
  if (minorExt) return [minorExt[1]!, minorExt[2]!]
  return null
}

export function expandGluedChordsInLine(line: string): string {
  return line.replace(
    /\b([A-G][#b♯♭]?m)(D7|C7|G7|A7|B7|E7|F7)\b/gi,
    '$1 $2',
  )
}