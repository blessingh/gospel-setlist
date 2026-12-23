import { romanizeTamilTitle } from '../tamil/romanizeTamilTitle'
import { isChordOnlyLine, isChordToken } from './chordLineDetect'
import {
  firstChordInChart,
  firstTamilLyricLine,
  normalizeOcrChartLayout,
} from './normalizeOcrChart'
import { chartHasSubstantialTamil } from './repairOcrChart'
import {
  extractTitlesFromHeaderLines,
  isLatinTransliterationLine,
  KEY_LINE,
} from './titleFromOcr'

const SECTION_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|HOOK|INSTRUMENTAL|SECTION\s*\d*|END)/i

const NUMBER_CHORD =
  /^[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?$/i

function normalizeKey(raw: string): string {
  return raw
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/maj/i, '')
    .replace(/min/i, 'm')
    .trim()
}

function inferSongKey(chord: string | undefined): string | undefined {
  if (!chord) return undefined
  const c = normalizeKey(chord)
  if (c.endsWith('m') && c.length > 1) return c
  return c.replace(/7$/, '').replace(/maj7$/, '').replace(/m7$/, 'm') || c
}

function looksLikeTitle(line: string): boolean {
  const t = line.trim()
  if (!t || t.length > 120) return false
  if (SECTION_LINE.test(t)) return false
  if (KEY_LINE.test(t)) return false
  if (isChordOnlyLine(t)) return false
  if (/^\d+[\s.)]/.test(t)) return false
  return true
}

function isHeaderLine(line: string, headerCount: number): boolean {
  if (isLatinTransliterationLine(line)) return headerCount < 3
  const hasTamil = /[\u0B80-\u0BFF]/.test(line)
  if (hasTamil) return headerCount === 0 && looksLikeTitle(line)
  return looksLikeTitle(line) && headerCount < 2
}

export interface ParsedChartOcr {
  title: string
  titleTa?: string
  titleEn?: string
  key?: string
  rawChart: string
  chordStyle: 'number' | 'symbol'
}

/**
 * Turn noisy OCR text into title, key, and two-line chart paste.
 */
export function parseOcrChartText(text: string): ParsedChartOcr {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim().replace(/\u200C/g, ''))

  let key: string | undefined
  const headerLines: string[] = []
  const bodyLines: string[] = []
  let letterChords = 0
  let numberChords = 0
  let inBody = false

  for (const line of lines) {
    if (!line) continue

    const keyMatch = line.match(KEY_LINE)
    if (keyMatch) {
      key = normalizeKey(keyMatch[1])
      if (!inBody) continue
    }

    if (isChordOnlyLine(line)) {
      inBody = true
      for (const tok of line.split(/\s+/)) {
        const x = tok.replace(/,/g, '')
        if (NUMBER_CHORD.test(x)) numberChords++
        else if (isChordToken(x) && /[A-G#b]/.test(x)) letterChords++
      }
      bodyLines.push(line)
      continue
    }

    if (!inBody && isHeaderLine(line, headerLines.length)) {
      headerLines.push(line)
      continue
    }

    inBody = true
    bodyLines.push(line)
  }

  const titles = extractTitlesFromHeaderLines(headerLines, romanizeTamilTitle)
  let title = titles.title
  let titleTa = titles.titleTa
  let titleEn = titles.titleEn

  let rawChart = normalizeOcrChartLayout(bodyLines.join('\n'))

  if (!key) {
    key = inferSongKey(firstChordInChart(rawChart))
  }

  const firstTamil = firstTamilLyricLine(rawChart)
  const hasTamil = chartHasSubstantialTamil(title + rawChart)

  if ((!title || title === 'Untitled song') && hasTamil && firstTamil) {
    title = firstTamil
    titleTa = firstTamil
    if (!titleEn) titleEn = romanizeTamilTitle(firstTamil)
  }

  if (!title) title = 'Untitled song'

  const chordStyle: 'number' | 'symbol' =
    letterChords > numberChords ? 'symbol' : 'number'

  if (hasTamil && titleTa && !titleEn) {
    titleEn = romanizeTamilTitle(titleTa)
  }

  return {
    title,
    titleEn: hasTamil ? titleEn : titleEn ?? (title !== 'Untitled song' ? title : undefined),
    titleTa: hasTamil ? titleTa : undefined,
    key,
    rawChart: rawChart || text.trim(),
    chordStyle,
  }
}