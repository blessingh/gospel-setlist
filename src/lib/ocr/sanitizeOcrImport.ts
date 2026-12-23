import { isChordOnlyLine, isChordToken } from './chordLineDetect'
import type { ParsedChartOcr } from './parseOcrChartText'
import { KEY_LINE } from './titleFromOcr'
import { chartHasSubstantialTamil } from './repairOcrChart'

const SECTION_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|TAG|HOOK|INSTRUMENTAL|SECTION\s*\d*|END)/i

const TAMIL = /[\u0B80-\u0BFF]/g

function chordishTitle(line: string): boolean {
  const parts = line.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return true
  const chords = parts.filter((p) => isChordToken(p.replace(/,/g, ''))).length
  if (isChordOnlyLine(line)) return true
  if (chords >= 2) return true
  if (chords === 1 && parts.length <= 2) return true
  return false
}

export function isPlausibleEnglishTitle(line: string | undefined): boolean {
  if (!line?.trim()) return false
  const t = line.trim()
  if (t.length < 3 || t.length > 90) return false
  if (SECTION_LINE.test(t)) return false
  if (KEY_LINE.test(t)) return false
  if (/[\u0B80-\u0BFF]/.test(t)) return false
  if (chordishTitle(t)) return false
  const letters = (t.match(/[A-Za-z]/g) ?? []).length
  return letters >= 4 && letters / t.replace(/\s/g, '').length >= 0.45
}

function isPlausibleTamilTitle(line: string | undefined): boolean {
  if (!line?.trim()) return false
  const tamil = (line.match(TAMIL) ?? []).length
  if (tamil < 3) return false
  if (chordishTitle(line)) return false
  return true
}

/** Best English title from the top of the OCR page (before the chart body). */
export function guessEnglishSongTitle(ocrText: string): string | undefined {
  const lines = ocrText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 24)

  for (const line of lines) {
    if (SECTION_LINE.test(line)) continue
    if (KEY_LINE.test(line)) continue
    if (/^verse\s+\d+/i.test(line)) continue
    if (isPlausibleEnglishTitle(line)) return line
  }
  return undefined
}

export function lyricLinesLookFailed(ocrChart: string): boolean {
  const lines = ocrChart.split('\n').map((l) => l.trim()).filter(Boolean)
  const lyrics = lines.filter((l) => {
    if (isChordOnlyLine(l)) return false
    if (SECTION_LINE.test(l)) return false
    return true
  })
  if (lyrics.length < 2) return true
  const tiny = lyrics.filter((l) => l.replace(/\s/g, '').length <= 2).length
  return tiny > lyrics.length * 0.35
}

export function finalizeOcrImport(
  parsed: ParsedChartOcr,
  rawChart: string,
  fullOcrText: string,
): {
  title: string
  titleTa?: string
  titleEn?: string
  key?: string
  rawChart: string
  chordStyle: 'number' | 'symbol'
} {
  const substantialTamil = chartHasSubstantialTamil(
    `${fullOcrText}\n${rawChart}\n${parsed.title}`,
  )

  let titleTa = parsed.titleTa
  let titleEn = parsed.titleEn

  if (!substantialTamil) {
    titleTa = undefined
    const guessed = guessEnglishSongTitle(fullOcrText)
    if (guessed) {
      titleEn = guessed
    } else if (!isPlausibleEnglishTitle(titleEn)) {
      titleEn = isPlausibleEnglishTitle(parsed.title) ? parsed.title : undefined
    }
  } else {
    if (!isPlausibleTamilTitle(titleTa)) titleTa = undefined
    if (!isPlausibleEnglishTitle(titleEn)) titleEn = undefined
    if (titleTa && !titleEn) {
      titleEn = undefined
    }
  }

  const title =
    titleEn ?? titleTa ?? (isPlausibleEnglishTitle(parsed.title) ? parsed.title : 'Untitled song')

  return {
    title,
    titleTa,
    titleEn,
    key: parsed.key,
    rawChart,
    chordStyle: parsed.chordStyle,
  }
}