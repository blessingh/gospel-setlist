import { isChordOnlyLine, isChordToken } from './chordLineDetect'

const INLINE_LEADING_CHORD =
  /^([A-G][#b♯♭]?(?:m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?)\s+(.+)$/i

/** Collapse OCR gaps; drop dashed rules; keep chord ↔ lyric pairs. */
export function normalizeOcrChartLayout(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (/^[-_–—]{3,}$/.test(trimmed)) {
      if (out.length > 0 && out[out.length - 1] !== '') {
        out.push('')
      }
      continue
    }
    if (!trimmed) {
      if (out.length > 0 && out[out.length - 1] === '') continue
      out.push('')
      continue
    }
    out.push(trimmed)
  }

  const paired: string[] = []
  let i = 0
  while (i < out.length) {
    const line = out[i]
    if (!line) {
      i += 1
      continue
    }

    const inline = line.match(INLINE_LEADING_CHORD)
    if (inline) {
      const chord = inline[1]!
      const rest = inline[2]!.trim()
      if (
        rest.length >= 4 &&
        isChordToken(chord) &&
        !isChordOnlyLine(rest) &&
        /[a-z]/i.test(rest)
      ) {
        paired.push(chord)
        paired.push(rest)
        i += 1
        continue
      }
    }

    if (isChordOnlyLine(line)) {
      paired.push(line)
      i += 1
      while (i < out.length && out[i] === '') i += 1
      if (i < out.length && !isChordOnlyLine(out[i]!)) {
        paired.push(out[i]!)
        i += 1
      }
      continue
    }

    paired.push(line)
    i += 1
  }

  return paired.join('\n').trim()
}

export function firstChordInChart(text: string): string | undefined {
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (isChordOnlyLine(t)) {
      const first = t.split(/\s+/)[0]
      return first
        ?.replace(/♯/g, '#')
        .replace(/♭/g, 'b')
    }
  }
  return undefined
}

export function firstTamilLyricLine(text: string): string | undefined {
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t || isChordOnlyLine(t)) continue
    if (/[\u0B80-\u0BFF]/.test(t)) {
      return t.replace(/\u200C/g, '').trim()
    }
  }
  return undefined
}