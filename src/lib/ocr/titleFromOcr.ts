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

export function extractTitlesFromHeaderLines(
  headerLines: string[],
  romanizeTamil: (tamil: string) => string,
): ExtractedTitles {
  let titleTa: string | undefined
  let titleEn: string | undefined

  for (const raw of headerLines) {
    const line = raw.replace(/^\d+[\s.)]+/, '').trim()
    if (!line) continue

    const hasTamil = /[\u0B80-\u0BFF]/.test(line)
    const latin = isLatinTransliterationLine(line)

    if (hasTamil) {
      if (!titleTa) titleTa = line
      continue
    }
    if (latin) {
      if (!titleEn) titleEn = line
      continue
    }
  }

  if (titleTa && !titleEn) {
    titleEn = romanizeTamil(titleTa)
  }

  const title = titleTa ?? titleEn ?? ''

  return { titleTa, titleEn, title }
}