import { isChordToken } from './chordLineDetect'
import type { OcrTextLine, OcrWordSpan } from './ocrLines'
import { bboxCenterX } from './ocrLines'

function normalizeChordToken(raw: string): string {
  return raw
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/,/g, '')
    .trim()
}

function chordWordsFromLine(line: OcrTextLine): OcrWordSpan[] {
  if (line.words.length > 0) {
    return line.words
      .map((w) => ({ ...w, text: normalizeChordToken(w.text) }))
      .filter((w) => w.text && isChordToken(w.text))
  }
  return line.text
    .trim()
    .split(/\s+/)
    .map((t) => normalizeChordToken(t))
    .filter((t) => t && isChordToken(t))
    .map((text, i) => ({
      text,
      bbox: {
        x0: line.bbox.x0 + i * 24,
        y0: line.bbox.y0,
        x1: line.bbox.x0 + (i + 1) * 24,
        y1: line.bbox.y1,
      },
    }))
}

/** Lyric line text with single spaces between OCR words (editor + renderer format). */
export function lyricTextFromLine(line: OcrTextLine): string {
  if (line.words.length > 0) {
    return line.words.map((w) => w.text.trim()).filter(Boolean).join(' ')
  }
  return line.text.trim()
}

export function wordStartColumns(lyricWords: OcrWordSpan[]): number[] {
  const starts: number[] = []
  let col = 0
  for (let i = 0; i < lyricWords.length; i++) {
    starts.push(col)
    col += lyricWords[i].text.length
    if (i < lyricWords.length - 1) col += 1
  }
  return starts
}

function placeChord(line: string[], col: number, chord: string) {
  const needed = col + chord.length
  while (line.length < needed) line.push(' ')
  for (let i = 0; i < chord.length; i++) {
    const idx = col + i
    if (line[idx] === ' ' || line[idx] === undefined) {
      line[idx] = chord[i]!
    }
  }
}

/**
 * Space-pad chord symbols above lyric words using horizontal OCR positions.
 */
export function buildAlignedChordRow(
  chordLine: OcrTextLine,
  lyricLine: OcrTextLine,
): string {
  const chords = chordWordsFromLine(chordLine)
  const lyricWords = lyricLine.words.length
    ? lyricLine.words
    : lyricTextFromLine(lyricLine)
        .split(/\s+/)
        .filter(Boolean)
        .map((text, i) => ({
          text,
          bbox: {
            x0: lyricLine.bbox.x0 + i * 40,
            y0: lyricLine.bbox.y0,
            x1: lyricLine.bbox.x0 + (i + 1) * 40,
            y1: lyricLine.bbox.y1,
          },
        }))

  if (chords.length === 0) return chordLine.text.trim()
  const lyricText = lyricTextFromLine(lyricLine)
  if (!lyricText) {
    return chords.map((c) => c.text).join(' ')
  }

  const starts = wordStartColumns(lyricWords)
  const lyricLeft = lyricLine.bbox.x0
  const lyricRight = lyricLine.bbox.x1
  const lyricWidth = Math.max(lyricRight - lyricLeft, 1)

  const slots = Array(Math.max(lyricText.length, 1)).fill(' ') as string[]
  const wordUseCount = new Map<number, number>()

  const sortedChords = [...chords].sort(
    (a, b) => bboxCenterX(a.bbox) - bboxCenterX(b.bbox),
  )

  for (const cw of sortedChords) {
    const cx = bboxCenterX(cw.bbox)
    let wordIdx = 0
    if (lyricWords.length > 0) {
      let best = 0
      let bestDist = Infinity
      for (let i = 0; i < lyricWords.length; i++) {
        const dist = Math.abs(cx - bboxCenterX(lyricWords[i]!.bbox))
        if (dist < bestDist) {
          bestDist = dist
          best = i
        }
      }
      wordIdx = best
    }

    const used = wordUseCount.get(wordIdx) ?? 0
    wordUseCount.set(wordIdx, used + 1)

    let col =
      lyricWords.length > 0
        ? (starts[wordIdx] ?? 0) + used * (cw.text.length + 1)
        : Math.round(((cx - lyricLeft) / lyricWidth) * Math.max(lyricText.length - 1, 0))

    col = Math.max(0, Math.min(col, Math.max(lyricText.length - 1, 0)))
    placeChord(slots, col, cw.text)
  }

  return slots.join('').replace(/\s+$/g, '')
}