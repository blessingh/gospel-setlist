import { isChordSymbolToken } from './chordSymbols'

export function isChordToken(t: string): boolean {
  return isChordSymbolToken(t)
}

/** Line contains only chord symbols (Nashville or letter), separated by spaces. */
export function isChordLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  const tokens = trimmed.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return false
  return tokens.every(isChordToken)
}