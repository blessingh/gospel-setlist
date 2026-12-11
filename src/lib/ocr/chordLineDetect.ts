const NUMBER_CHORD =
  /^[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?$/i

/** Letter/symbol chords incl. A7, F#m, Bm, etc. */
export const LETTER_CHORD =
  /^[A-G][#b♯♭]?(?:m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?$/i

export function isChordToken(t: string): boolean {
  const x = t.replace(/,/g, '').trim()
  return NUMBER_CHORD.test(x) || LETTER_CHORD.test(x)
}

export function isChordOnlyLine(line: string): boolean {
  const tokens = line
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/,/g, ''))
    .filter(Boolean)
  if (tokens.length === 0) return false
  return tokens.every(isChordToken)
}