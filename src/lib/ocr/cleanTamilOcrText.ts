import { parsePlainSectionLabel } from '../chords/sectionLabels'
import { LETTER_CHORD } from './chordLineDetect'
import { KEY_LINE } from './titleFromOcr'

const TAMIL_LETTER = /[\u0B85-\u0BB9]/g

function chordTokens(token: string): string[] {
  const clean = token
    .replace(/^[.,~'|]+|[.,'|]+$/g, '')
    .replace(/^([A-G])M7$/, '$1maj7')
    .replace(/^(?:Cc|c)$/, 'C')
  if (/^[A-G]{2,3}$/.test(clean)) return [...clean]
  return /^[A-G]/.test(clean) && LETTER_CHORD.test(clean) ? [clean] : []
}

/** Clean OCR in reading order. Never borrow chords from below a lyric. */
export function cleanTamilOcrText(raw: string): string {
  const result: string[] = []
  let bodyStarted = false
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.replace(/[\u200C\u200D]/g, '').trim()
    if (!line) continue
    const section = parsePlainSectionLabel(line)
    if (section || KEY_LINE.test(line)) {
      result.push(section ?? line)
      continue
    }

    const tamilLetters = (line.match(TAMIL_LETTER) ?? []).length
    const words = line.split(/\s+/)
    if (tamilLetters >= 3) {
      bodyStarted = true
      const firstTamil = words.findIndex((word) => /[\u0B85-\u0BB9]/.test(word))
      const lastTamil = words.findLastIndex((word) => /[\u0B85-\u0BB9]/.test(word))
      // When OCR merges two printed rows, chord tokens in the lyric aren't
      // reliable enough to assign to this line. Keep the legible lyric.
      const lyric = words.slice(firstTamil, lastTamil + 1)
        .join(' ')
        .replace(/^[^\u0B80-\u0BFF]+|[^\u0B80-\u0BFF.!?]+$/g, '')
      if (lyric) result.push(lyric)
      continue
    }

    // Keep headings before the chart. Don't turn portions of OCR junk into chords.
    const chords = words.flatMap(chordTokens)
    const hasNoise = words.some((word) => /[A-Za-z]{2,}/.test(word) && !chordTokens(word).length)
    if (chords.length && !hasNoise && !/[()]/.test(line) &&
      (bodyStarted || chords.length >= 2 || words.length === 1)) {
      bodyStarted = true
      result.push(chords.join(' '))
    } else if (!bodyStarted && /[A-Za-z]{3,}/.test(line)) {
      result.push(line)
    }
  }
  return result.join('\n')
}
