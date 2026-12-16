const NUMBER_CHORD =
  /^[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?$/i
const LETTER_CHORD =
  /^[A-G][#b♯♭]?(?:m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?$/i

export function isChordToken(t: string): boolean {
  return NUMBER_CHORD.test(t) || LETTER_CHORD.test(t)
}

/** Line contains only chord symbols (Nashville or letter), separated by spaces. */
export function isChordLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  const tokens = trimmed.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return false
  return tokens.every(isChordToken)
}