import { isChordOnlyLine } from './chordLineDetect'

const SECTION_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|HOOK|INSTRUMENTAL|SECTION\s*\d*|END)/i

export const KEY_LINE = /^key\s*[:]\s*([A-G][#b♯♭]?(?:m|maj|min)?)/i

function looksLikeTitle(line: string): boolean {
  const t = line.trim()
  if (!t || t.length > 120) return false
  if (SECTION_LINE.test(t)) return false
  if (KEY_LINE.test(t)) return false
  if (isChordOnlyLine(t)) return false
  if (/^\d+[\s.)]/.test(t)) return false
  return true
}

/** Latin transliteration line (e.g. Alleluya kartharaye) above the chart. */
export function isLatinTransliterationLine(line: string): boolean {
  const t = line.trim()
  if (!looksLikeTitle(t)) return false
  if (/[\u0B80-\u0BFF]/.test(t)) return false
  if (!/[A-Za-z]{2,}/.test(t)) return false
  const letters = (t.match(/[A-Za-z]/g) || []).length
  const total = t.replace(/\s/g, '').length
  return letters / Math.max(total, 1) >= 0.55
}

export interface ExtractedTitles {
  titleTa?: string
  titleEn?: string
  /** Display title fallback */
  title: string
}

function scoreLatinTitleLine(line: string): number {
  let score = 0
  if (/\s[-–]\s*[A-G][#b♯♭]?m?\b/i.test(line)) score += 28
  if (/\([A-G][#b♯♭]?m?\)/i.test(line)) score += 8
  const words = line.match(/[A-Za-z]{3,}/g) ?? []
  score += words.length * 5
  if (words.some((w) => w.length >= 6)) score += 12
  if (/^[a-z]{1,2}\s+[A-Z]/i.test(line)) score += 6
  if (words.length <= 2 && line.length < 14) score -= 15
  return score
}

export function extractTitlesFromHeaderLines(
  headerLines: string[],
  romanizeTamil: (tamil: string) => string,
): ExtractedTitles {
  let titleTa: string | undefined
  let bestLatin: { line: string; score: number } | undefined

  for (const raw of headerLines) {
    const line = raw.replace(/^\d+[\s.)]+/, '').trim()
    if (!line) continue

    const hasTamil = /[\u0B80-\u0BFF]/.test(line)
    const latin = isLatinTransliterationLine(line)

    if (hasTamil) {
      if (!titleTa) titleTa = line
      continue
    }
    if (latin || looksLikeTitle(line)) {
      const score = scoreLatinTitleLine(line)
      if (!bestLatin || score > bestLatin.score) {
        bestLatin = { line, score }
      }
    }
  }

  let titleEn =
    bestLatin && bestLatin.score >= 8 ? bestLatin.line : undefined

  if (titleTa && !titleEn) {
    titleEn = romanizeTamil(titleTa)
  }

  const title = titleTa ?? titleEn ?? ''

  return { titleTa, titleEn, title }
}