import type Tesseract from 'tesseract.js'
import {
  buildAlignedChordRow,
  lyricTextFromLine,
} from './buildAlignedChordRow'
import { parsePlainSectionLabel } from '../chords/sectionLabels'
import { isChordOnlyLine } from './chordLineDetect'
import { flattenOcrLines, type OcrTextLine } from './ocrLines'

function ocrSectionLabel(line: string): string | null {
  return parsePlainSectionLabel(line.trim())
}

function isLyricLine(line: OcrTextLine): boolean {
  const t = line.text.trim()
  if (!t) return false
  if (isChordOnlyLine(t)) return false
  if (ocrSectionLabel(t)) return false
  if (/[\u0B80-\u0BFF]/.test(t)) {
    const latin = (t.match(/[A-Za-z]/g) ?? []).length
    const tamil = (t.match(/[\u0B80-\u0BFF]/g) ?? []).length
    if (latin >= 3 || tamil <= 2) return false
    return true
  }
  if (/^[\d\s.)+-]+$/.test(t)) return false
  return t.length > 1 && !isChordOnlyLine(t)
}

function lineGap(a: OcrTextLine, b: OcrTextLine): number {
  return b.bbox.y0 - a.bbox.y1
}

function findLyricBelow(
  chordLine: OcrTextLine,
  lines: OcrTextLine[],
  fromIndex: number,
): OcrTextLine | null {
  const maxGap = Math.max(chordLine.bbox.y1 - chordLine.bbox.y0, 8) * 2.5
  for (let j = fromIndex; j < lines.length; j++) {
    const candidate = lines[j]!
    if (candidate.bbox.y0 < chordLine.bbox.y0 - 2) continue
    if (candidate === chordLine) continue
    const gap = lineGap(chordLine, candidate)
    if (gap < -4) continue
    if (gap > maxGap) break
    if (isLyricLine(candidate)) return candidate
    if (isChordOnlyLine(candidate.text.trim())) break
  }
  return null
}

/**
 * Build two-line chart paste from OCR bounding boxes (chord columns above lyrics).
 */
export function chartFromOcrGeometry(page: Tesseract.Page): string | null {
  const lines = flattenOcrLines(page)
  if (lines.length === 0) return null

  const out: string[] = []
  const consumed = new Set<OcrTextLine>()

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const trimmed = line.text.trim()
    if (!trimmed || consumed.has(line)) continue

    const section = ocrSectionLabel(trimmed)
    if (section) {
      out.push(section)
      consumed.add(line)
      continue
    }

    if (isChordOnlyLine(trimmed)) {
      const lyric = findLyricBelow(line, lines, i + 1)
      if (lyric) {
        out.push(buildAlignedChordRow(line, lyric))
        out.push(lyricTextFromLine(lyric))
        consumed.add(line)
        consumed.add(lyric)
        continue
      }
      out.push(trimmed)
      consumed.add(line)
      continue
    }

    if (isLyricLine(line)) {
      out.push(lyricTextFromLine(line))
      consumed.add(line)
      continue
    }
  }

  const body = out.join('\n').trim()
  return body.length > 0 ? body : null
}