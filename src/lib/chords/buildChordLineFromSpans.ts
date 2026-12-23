import { normalizeWtChordSymbol } from './importChordSpelling'
import { CHORD_TOKEN_IN_LINE_RE } from './chordSymbols'

/** Space-aligned chord row for a monospace lyric line. */
export function buildChordLineFromSpans(
  spans: Array<{ lyricIndex: number; chord: string }>,
  lyric: string,
): string {
  const lyricLine = lyric.trimEnd()
  const sorted = [...spans].sort((a, b) => a.lyricIndex - b.lyricIndex)
  const chordChars: string[] =
    lyricLine.length > 0 ? Array.from({ length: lyricLine.length }, () => ' ') : []

  let lastEnd = -1
  for (const { lyricIndex, chord: rawChord } of sorted) {
    const chord = normalizeWtChordSymbol(rawChord)
    if (!chord) continue
    let start = lyricIndex
    if (lastEnd >= 0) {
      start = Math.max(start, lastEnd + 2)
    }
    for (let j = 0; j < chord.length; j++) {
      const pos = start + j
      while (chordChars.length <= pos) chordChars.push(' ')
      chordChars[pos] = chord[j]!
    }
    lastEnd = start + chord.length - 1
  }
  return reflowSpacedChordLine(chordChars.join('').replace(/\s+$/, ''))
}

/** Separate glued tokens (BbG, EbDm/C) with at least one space. */
export function reflowSpacedChordLine(line: string): string {
  const trimmed = line.replace(/\s+$/, '')
  if (!trimmed.trim()) return trimmed

  const re = new RegExp(CHORD_TOKEN_IN_LINE_RE.source, 'gi')
  const tokens: Array<{ index: number; text: string }> = []
  let match = re.exec(trimmed)
  while (match) {
    tokens.push({ index: match.index, text: match[0]! })
    match = re.exec(trimmed)
  }
  if (tokens.length < 2) return trimmed

  let out = ''
  let lastEnd = -1
  for (const { index, text } of tokens) {
    let start = index
    if (lastEnd >= 0) start = Math.max(start, lastEnd + 2)
    while (out.length < start) out += ' '
    out += text
    lastEnd = start + text.length - 1
  }
  return out.replace(/\s+$/, '')
}