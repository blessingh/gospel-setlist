import { bracketChartLinesToChart } from './bracketChartLines.ts'

const CHORD_SHEET_MARKER = '\n[Chord sheet]\n'

const CHORD_ON_LINE_RE =
  /(?:\([^)]*\)|\(?[A-G](?:#|b)?[A-Za-z0-9+#/]*(?:\([^)]*\))?\)?)/g

function snapToWordBoundary(line: string, position: number): number {
  const boundaries = [
    0,
    line.length,
    ...[...line.matchAll(/\s+/g)].map((m) => (m.index ?? 0) + m[0]!.length),
  ]
  return boundaries.reduce((closest, boundary) =>
    Math.abs(boundary - position) < Math.abs(closest - position)
      ? boundary
      : closest,
  0)
}

/** Pair lyric lines with rows under `[Chord sheet]` → inline `[Chord]` markers. */
export function mergeChristianSongbookChordSheet(fullText: string): string {
  const markerIndex = fullText.indexOf(CHORD_SHEET_MARKER)
  if (markerIndex < 0) return fullText

  const lyricLines = fullText.slice(0, markerIndex).split(/\r?\n/)
  const chordLines = fullText
    .slice(markerIndex + CHORD_SHEET_MARKER.length)
    .split(/\r?\n/)

  return lyricLines
    .map((lyricLine, index) => {
      const chordLine = chordLines[index] ?? ''
      const insertions = [...chordLine.matchAll(CHORD_ON_LINE_RE)]
        .map((match) => ({
          position: snapToWordBoundary(
            lyricLine,
            Math.min(match.index ?? 0, lyricLine.length),
          ),
          chord: match[0]!.replace(
            /^\(([A-G](?:#|b)?[A-Za-z0-9+#/]*)\)$/,
            '$1',
          ),
        }))
        .filter((item) => item.chord)

      if (!insertions.length) return lyricLine

      insertions.sort((a, b) => b.position - a.position)
      let merged = lyricLine
      for (const { position, chord } of insertions) {
        merged = `${merged.slice(0, position)}[${chord}]${merged.slice(position)}`
      }
      return merged
    })
    .join('\n')
}

export function chartFromChordsForChristLyricsField(lyrics: string): string {
  const trimmed = lyrics.replace(/\r\n/g, '\n').trim()
  if (!trimmed) return ''

  if (trimmed.includes(CHORD_SHEET_MARKER)) {
    const before = trimmed.slice(0, trimmed.indexOf(CHORD_SHEET_MARKER))
    if (before.includes('[')) {
      return bracketChartLinesToChart(before)
    }
    const merged = mergeChristianSongbookChordSheet(trimmed)
    return bracketChartLinesToChart(merged)
  }

  if (trimmed.includes('[')) {
    return bracketChartLinesToChart(trimmed)
  }

  return trimmed
}