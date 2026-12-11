import type { RenderOptions } from './renderSong'

const CHORD_TOKEN =
  /[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?|[A-G][#b♯♭]?(?:m7|maj7|7|9|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?/gi

export interface ChordAtPosition {
  chord: string
  center: number
}

export function extractChordsWithPosition(chordLine: string): ChordAtPosition[] {
  const re = new RegExp(CHORD_TOKEN.source, 'gi')
  const out: ChordAtPosition[] = []
  let match: RegExpExecArray | null
  while ((match = re.exec(chordLine)) !== null) {
    out.push({
      chord: match[0],
      center: match.index + match[0].length / 2,
    })
  }
  return out
}

function lyricWords(lyricLine: string): string[] {
  return lyricLine.trim().split(/\s+/).filter(Boolean)
}

/** Place each chord above the lyric word bucket implied by its column in the chord row. */
export function groupChordsByLyricWords(
  chordLine: string,
  words: string[],
): string[][] {
  const tokens = extractChordsWithPosition(chordLine)
  const groups = words.map(() => [] as string[])
  if (tokens.length === 0 || words.length === 0) return groups

  if (tokens.length === words.length) {
    const sorted = [...tokens].sort((a, b) => a.center - b.center)
    sorted.forEach((t, i) => {
      groups[i].push(t.chord)
    })
    return groups
  }

  const span = Math.max(chordLine.trimEnd().length, 1)

  for (const t of tokens) {
    const ratio = t.center / span
    const wordIdx = Math.min(
      words.length - 1,
      Math.max(0, Math.floor(ratio * words.length)),
    )
    groups[wordIdx].push(t.chord)
  }

  return groups
}

export function canUseWordColumnLayout(
  chordLine: string,
  lyricLine: string,
): boolean {
  const words = lyricWords(lyricLine)
  const chords = extractChordsWithPosition(chordLine)
  return words.length >= 2 && chords.length >= 1 && /\s/.test(lyricLine.trim())
}

export function buildWordColumnPairHtml(
  chordLine: string,
  lyricLine: string,
  escapeHtml: (s: string) => string,
  formatChord: (token: string, options: RenderOptions) => string,
  options: RenderOptions,
): string {
  const words = lyricWords(lyricLine)
  const groups = groupChordsByLyricWords(chordLine, words)

  const columns = words
    .map((word, i) => {
      const chordText = groups[i]
        .map((c) => formatChord(c, options))
        .join('\u00a0\u00a0')
      return (
        `<span class="word-stack">` +
        `<span class="chord-token">${escapeHtml(chordText)}</span>` +
        `<span class="lyric-line">${escapeHtml(word)}</span>` +
        `</span>`
      )
    })
    .join('')

  return `<div class="sheet-pair sheet-pair--words">${columns}</div>`
}