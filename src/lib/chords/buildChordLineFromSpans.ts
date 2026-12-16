/** Space-aligned chord row for a monospace lyric line. */
export function buildChordLineFromSpans(
  spans: Array<{ lyricIndex: number; chord: string }>,
  lyric: string,
): string {
  const lyricLine = lyric.trimEnd()
  /** Chord row is spaces only (not lyric glyphs); chords sit at lyric column indices. */
  const chordChars: string[] =
    lyricLine.length > 0 ? Array.from({ length: lyricLine.length }, () => ' ') : []
  for (const { lyricIndex, chord } of spans) {
    for (let j = 0; j < chord.length; j++) {
      const pos = lyricIndex + j
      while (chordChars.length <= pos) chordChars.push(' ')
      chordChars[pos] = chord[j]!
    }
  }
  return chordChars.join('').replace(/\s+$/, '')
}