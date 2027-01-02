import { buildChordLineFromSpans } from './chordLineFromSpans.ts'
import { normalizeWtChordSymbol } from './importChordTokens.ts'

const BRACKET_CHORD_RE = /\[([^\]]+)\]/g

function cleanLyricLine(line: string): string {
  return line
    .replace(/\(\d+\)/g, '')
    .replace(/\s+/g, ' ')
    .trimEnd()
}

export function splitBracketChordLine(
  line: string,
): { chordLine: string; lyricLine: string } | null {
  const spans: Array<{ lyricIndex: number; chord: string }> = []
  let lyric = ''
  let lastIndex = 0
  BRACKET_CHORD_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = BRACKET_CHORD_RE.exec(line)) !== null) {
    lyric += line.slice(lastIndex, match.index)
    const chord = match[1]?.trim()
    if (chord && normalizeWtChordSymbol(chord)) {
      spans.push({ lyricIndex: lyric.length, chord })
    }
    lastIndex = match.index + match[0].length
  }
  lyric += line.slice(lastIndex)
  const lyricLine = cleanLyricLine(lyric)
  if (!spans.length || !lyricLine) return null
  const chordLine = buildChordLineFromSpans(spans, lyricLine)
  if (!chordLine.trim()) return null
  return { chordLine, lyricLine }
}

/** ChordsforChrist / chordpro-style `[Am]word` lines → chord row + lyric row chart. */
export function bracketChartLinesToChart(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const raw = lines[i]!
    const trimmed = raw.trim()

    if (!trimmed) {
      if (out.length && out[out.length - 1] !== '') out.push('')
      i += 1
      continue
    }

    if (trimmed.includes('[')) {
      const pair = splitBracketChordLine(trimmed)
      if (pair) {
        out.push(pair.chordLine)
        out.push(pair.lyricLine)
        i += 1
        continue
      }

      const loneChord = trimmed.match(/^(\[[^\]]+\]\s*)+$/)
      if (loneChord) {
        const chords = [...trimmed.matchAll(BRACKET_CHORD_RE)]
          .map((m) => normalizeWtChordSymbol(m[1]?.trim() ?? ''))
          .filter(Boolean)
        const chordLine = chords.join(' ')
        const nextIdx = i + 1
        if (nextIdx < lines.length && lines[nextIdx]!.trim()) {
          const next = lines[nextIdx]!.trim()
          if (!next.includes('[')) {
            out.push(chordLine)
            out.push(cleanLyricLine(next))
            i += 2
            continue
          }
        }
        if (chordLine) out.push(chordLine)
        i += 1
        continue
      }
    }

    out.push(trimmed)
    i += 1
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()
}