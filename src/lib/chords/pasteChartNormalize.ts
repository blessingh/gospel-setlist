import {
  buildChordLineFromSpans,
  reflowSpacedChordLine,
} from './buildChordLineFromSpans'
import {
  expandGluedChordsInLine,
  normalizeImportChordSpelling,
} from './importChordSpelling'
import { lineContainsLyricScript } from './chordSymbols'
import { isChordLine, isChordToken } from './chordLineDetect'
import { shouldDropLyricLeakChordRow } from './lyricChordLeak'
import { isGarbageScrapeChordRow, repairBrokenWtChordLine } from './scrapeChordRow'
import { sanitizeMixedChordRow } from './sanitizeChordRow'
import { bracketChartLinesToChart } from './bracketChartLines'
import { parsePlainSectionLabel } from './sectionLabels'

const LETTER_CHORD_START =
  /^[A-G][#b♯♭]?(?:m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?/i

/** Tamil script — chord letters sit at boundaries next to these. */
function isLyricScriptChar(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return (
    (code >= 0x0b80 && code <= 0x0bff) ||
    (code >= 0x0900 && code <= 0x097f) ||
    (code >= 0x0c80 && code <= 0x0cff)
  )
}

function chordAt(line: string, index: number): string | null {
  if (index > 0) {
    const prev = line[index - 1]!
    if (!/\s/.test(prev) && !isLyricScriptChar(prev)) {
      return null
    }
  }
  const slice = line.slice(index)
  const m = slice.match(LETTER_CHORD_START)
  if (!m || !isChordToken(m[0])) return null
  const chord = m[0]
  const after = slice[chord.length]
  // English words (And, Echoing, gladsome…) — not lone A–G roots inside a word.
  if (
    chord.length === 1 &&
    /^[A-Ga-g]$/.test(chord) &&
    after &&
    /[a-z]/.test(after)
  ) {
    return null
  }
  return chord
}

function lineLooksLikeEnglishLyric(trimmed: string): boolean {
  if (lineContainsLyricScript(trimmed)) return false
  const words = trimmed.split(/\s+/).filter(Boolean)
  if (words.length < 2) return false
  return trimmed.replace(/[^A-Za-z']/g, '').length >= 10
}

export function findEmbeddedChords(line: string): Array<{ index: number; chord: string }> {
  const spans: Array<{ index: number; chord: string }> = []
  let i = 0
  while (i < line.length) {
    const chord = chordAt(line, i)
    if (chord) {
      spans.push({ index: i, chord })
      i += chord.length
      continue
    }
    i += 1
  }
  return spans
}

function lineHasEmbeddedChords(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed || isChordLine(trimmed)) return false
  if (lineContainsLyricScript(trimmed)) {
    /* lyrics may embed chord symbols */
  } else if (trimmed.split(/\s+/).some((t) => isChordToken(t))) {
    /* chord row from URL import — never split Cm/Fm or /G tokens */
    return false
  }
  if (parsePlainSectionLabel(trimmed)) return false
  const spans = findEmbeddedChords(trimmed)
  if (spans.length === 0) return false
  if (lineLooksLikeEnglishLyric(trimmed)) {
    const hasRealChord = spans.some(
      (s) => s.chord.length > 1 || /[#b\/\d]/.test(s.chord),
    )
    if (!hasRealChord) return false
  }
  const lyricOnly = removeEmbeddedChords(trimmed)
  return lyricOnly.length > 0
}

function removeEmbeddedChords(line: string): string {
  let lyric = ''
  let i = 0
  while (i < line.length) {
    const chord = chordAt(line, i)
    if (chord) {
      i += chord.length
      continue
    }
    lyric += line[i]
    i += 1
  }
  return lyric.trim()
}

export function splitInlineChordsLine(
  line: string,
): { chordLine: string; lyricLine: string } | null {
  const trimmedLine = line.trim()
  if (lineLooksLikeEnglishLyric(trimmedLine)) {
    const spansOnly = findEmbeddedChords(trimmedLine)
    const hasRealChord = spansOnly.some(
      (s) => s.chord.length > 1 || /[#b\/\d]/.test(s.chord),
    )
    if (!hasRealChord) return null
  }

  const spans: Array<{ lyricIndex: number; chord: string }> = []
  let lyric = ''
  let i = 0
  while (i < line.length) {
    const chord = chordAt(line, i)
    if (chord) {
      spans.push({ lyricIndex: lyric.length, chord })
      i += chord.length
      continue
    }
    lyric += line[i]
    i += 1
  }
  if (spans.length === 0) return null
  const lyricLine = lyric.trimEnd()
  if (!lyricLine.trim()) return null

  const chordLine = formatChordRowLine(buildChordLineFromSpans(spans, lyric))
  return { chordLine, lyricLine }
}

/** Strip simple HTML from chord sites; keep newlines and spaces. */
export function htmlClipboardToChartPlain(html: string): string {
  let text = html
  text = text.replace(/<br\s*\/?>/gi, '\n')
  text = text.replace(/<\/p>\s*/gi, '\n')
  text = text.replace(/<\/div>\s*/gi, '\n')
  text = text.replace(/<\/tr>\s*/gi, '\n')
  text = text.replace(/<\/li>\s*/gi, '\n')
  text = text.replace(/<[^>]+>/g, '')
  text = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
  return text.replace(/\r\n/g, '\n')
}

export function pastedChartNeedsNormalize(text: string): boolean {
  return text.split('\n').some((line) => lineHasEmbeddedChords(line))
}

/**
 * Turn site paste (often chords glued into Tamil lines) into chord row + lyric row pairs.
 */
/** Fix leftover HTML entities from URL import before chord/lyric pairing. */
function decodeChartEntityLeaks(text: string): string {
  return normalizeImportChordSpelling(text)
}

function formatChordRowLine(line: string): string {
  const trimmed = line.trim()
  if (/^\{[^}]+\}$/.test(trimmed)) return line.replace(/\s+$/, '')
  if (parsePlainSectionLabel(trimmed)) return line.replace(/\s+$/, '')
  const prepped = repairBrokenWtChordLine(line.trim())
  const cleaned = sanitizeMixedChordRow(
    reflowSpacedChordLine(expandGluedChordsInLine(prepped)),
  )
  return cleaned.replace(/\s+$/, '')
}

function nextNonEmptyTrimmed(lines: string[], from: number): number {
  for (let j = from; j < lines.length; j++) {
    if (lines[j]!.trim()) return j
  }
  return -1
}

export function normalizePastedChartText(raw: string): string {
  const prepped = raw.includes('[')
    ? bracketChartLinesToChart(decodeChartEntityLeaks(raw))
    : decodeChartEntityLeaks(raw)
  const lines = prepped.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]!
    const trimmed = line.trim()

    if (!trimmed) {
      out.push('')
      i += 1
      continue
    }

    const sectionLabel = parsePlainSectionLabel(trimmed)
    if (sectionLabel) {
      out.push(sectionLabel)
      i += 1
      continue
    }

    if (isChordLine(trimmed) && shouldDropLyricLeakChordRow(trimmed, lines, i)) {
      i += 1
      continue
    }

    if (isGarbageScrapeChordRow(trimmed)) {
      i += 1
      continue
    }

    if (!isChordLine(trimmed) && /^[a-g\s]+$/i.test(trimmed.replace(/\s+/g, '')) && trimmed.split(/\s+/).filter(Boolean).length >= 4) {
      i += 1
      continue
    }

    if (isChordLine(trimmed)) {
      const nextIdx = nextNonEmptyTrimmed(lines, i + 1)
      if (nextIdx >= 0 && isGarbageScrapeChordRow(lines[nextIdx]!.trim())) {
        const lyricIdx = nextNonEmptyTrimmed(lines, nextIdx + 1)
        if (
          lyricIdx >= 0 &&
          !isChordLine(lines[lyricIdx]!.trim()) &&
          !parsePlainSectionLabel(lines[lyricIdx]!.trim())
        ) {
          const chordOut = formatChordRowLine(line)
          if (chordOut.trim()) out.push(chordOut)
          out.push(lines[lyricIdx]!)
          i = lyricIdx + 1
          continue
        }
      }
    }

    if (isChordLine(trimmed) && i + 1 < lines.length) {
      const nextTrimmed = lines[i + 1]!.trim()
      if (nextTrimmed && !isChordLine(nextTrimmed)) {
        const chordOut = formatChordRowLine(line)
        if (chordOut.trim()) out.push(chordOut)
        out.push(lines[i + 1]!)
        i += 2
        continue
      }
    }

    if (isChordLine(trimmed)) {
      const chordOut = formatChordRowLine(line)
      if (chordOut.trim()) out.push(chordOut)
      i += 1
      continue
    }

    if (lineHasEmbeddedChords(line)) {
      const pair = splitInlineChordsLine(line)
      if (pair) {
        out.push(formatChordRowLine(pair.chordLine))
        out.push(pair.lyricLine)
        i += 1
        continue
      }
    }

    out.push(line)
    i += 1
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()
}

export function normalizeChartPasteFromClipboard(
  plain: string,
  html?: string | null,
): string {
  const plainCr = plain.replace(/\r\n/g, '\n')
  const fromHtml = html?.trim() ? htmlClipboardToChartPlain(html) : ''
  const base =
    fromHtml &&
    fromHtml.includes('\n') &&
    !plainCr.includes('\n') &&
    fromHtml.trim().length >= plainCr.trim().length
      ? fromHtml
      : plainCr || fromHtml
  return normalizePastedChartText(base)
}