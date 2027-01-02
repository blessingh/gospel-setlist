import { isChordOnlyLine, isChordToken } from './chordLineDetect'
import { chartHasSubstantialTamil } from './repairOcrChart'

const SECTION_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|TAG|HOOK|INSTRUMENTAL|SECTION\s*\d*|END)/i

const TAMIL = /[\u0B80-\u0BFF]/g

export function countTamilChars(text: string): number {
  return (text.match(TAMIL) ?? []).length
}

function looksLikeChordChartOcr(text: string): boolean {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  let chordRows = 0
  for (const line of lines) {
    if (isChordOnlyLine(line)) {
      chordRows += 1
      continue
    }
    const tokens = line.split(/\s+/).filter(Boolean)
    const chordish = tokens.filter((t) => isChordToken(t.replace(/[,~]/g, ''))).length
    if (chordish >= 2 && chordish / tokens.length >= 0.35) chordRows += 1
  }
  return chordRows >= 2
}

/** Latin OCR junk when Tesseract used English on a Tamil chord sheet. */
export function latinLyricsProbablyMisreadTamil(chart: string): boolean {
  const lines = chart
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const lyrics = lines.filter((l) => {
    if (isChordOnlyLine(l)) return false
    if (SECTION_LINE.test(l)) return false
    if (/[\u0B80-\u0BFF]/.test(l)) return false
    return l.replace(/\s/g, '').length >= 6
  })
  if (lyrics.length < 2) return false
  let suspicious = 0
  for (const line of lyrics) {
    const words = line.split(/\s+/).filter((w) => w.length >= 3)
    if (words.length < 2) {
      suspicious += 1
      continue
    }
    const englishish = words.filter(
      (w) => /^[A-Za-z'.]+$/.test(w) && /[aeiouAEIOU]/.test(w),
    ).length
    if (englishish / words.length < 0.4) suspicious += 1
  }
  return suspicious >= Math.min(2, Math.ceil(lyrics.length * 0.5))
}

/** Run `tam+eng` when English OCR did not pick up Tamil script on a chord chart. */
export function shouldRetryWithTamilOcr(ocrText: string, chart: string): boolean {
  if (chartHasSubstantialTamil(ocrText) || chartHasSubstantialTamil(chart)) {
    return false
  }
  if (!looksLikeChordChartOcr(ocrText)) return false
  if (countTamilChars(ocrText) >= 6 || countTamilChars(chart) >= 6) {
    return false
  }
  return (
    latinLyricsProbablyMisreadTamil(chart) ||
    countTamilChars(ocrText) === 0
  )
}
