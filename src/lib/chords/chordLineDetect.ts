import {
  expandGluedChordsInLine,
  normalizeChordRowToken,
  repairChordToken,
  splitGluedChordToken,
} from './importChordSpelling'
import { isChordSymbolToken, lineContainsLyricScript } from './chordSymbols'
import { parsePlainSectionLabel } from './sectionLabels'

export function isChordToken(t: string): boolean {
  return isChordSymbolToken(t)
}

function chordRowTokenRecognized(raw: string): boolean {
  const n = normalizeChordRowToken(raw)
  if (isChordSymbolToken(n)) return true
  const repaired = repairChordToken(n)
  if (repaired !== n && isChordSymbolToken(repaired)) return true
  const glued = splitGluedChordToken(n)
  if (glued?.every((p) => isChordSymbolToken(p))) return true
  return false
}

/** Line contains only chord symbols (Nashville or letter), separated by spaces. */
export function isChordLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  if (lineContainsLyricScript(trimmed)) return false
  if (parsePlainSectionLabel(trimmed)) return false

  const expanded = expandGluedChordsInLine(trimmed)
  const tokens = expanded.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return false

  return tokens.every(chordRowTokenRecognized)
}