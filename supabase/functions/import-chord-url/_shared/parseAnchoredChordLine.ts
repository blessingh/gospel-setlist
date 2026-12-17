import { buildChordLineFromSpans } from './chordLineFromSpans.ts'
import { pushImportChordsFromField } from './importChordTokens.ts'

/**
 * Walk inline chord anchors in HTML (sup, tamilchristiansongs spans, etc.)
 * and build a chord row + lyric row pair.
 */
export function parseAnchoredChordLine(
  inner: string,
  anchorRe: RegExp,
  chordFromMatch: (match: RegExpExecArray) => string,
  stripLyricHtml: (html: string) => string,
): { chordLine: string; lyricLine: string } | null {
  const chords: Array<{ lyricIndex: number; chord: string }> = []
  let lyric = ''
  let lastIndex = 0
  anchorRe.lastIndex = 0
  let match = anchorRe.exec(inner)
  while (match) {
    lyric += stripLyricHtml(inner.slice(lastIndex, match.index))
    pushImportChordsFromField(chords, chordFromMatch(match), lyric.length)
    lastIndex = match.index + match[0].length
    match = anchorRe.exec(inner)
  }
  lyric += stripLyricHtml(inner.slice(lastIndex))
  const lyricLine = lyric.trim()
  if (!lyricLine || chords.length === 0) return null
  const chordLine = buildChordLineFromSpans(chords, lyric)
  return { chordLine, lyricLine }
}