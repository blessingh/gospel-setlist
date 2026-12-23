import { expandGluedChordsInLine, repairChordToken } from '../chords/importChordSpelling'
import { isChordOnlyLine, isChordToken } from './chordLineDetect'

const TAMIL = /[\u0B80-\u0BFF]/g

/** True when Tamil looks like real lyrics, not OCR noise on an English chart. */
export function chartHasSubstantialTamil(text: string): boolean {
  const tamil = (text.match(TAMIL) ?? []).length
  if (tamil < 6) return false
  const latin = (text.match(/[A-Za-z]/g) ?? []).length
  return tamil >= 12 || tamil > latin * 0.12
}

function stripTamilNoise(line: string): string {
  return line.replace(TAMIL, ' ').replace(/\s+/g, ' ').trim()
}

/** Common OCR glitches on letter chords (often next to lyrics). */
function normalizeChordOcrNoise(line: string): string {
  return line
    .replace(/™/g, 'm7')
    .replace(/[""'']/g, ' ')
    .replace(/[|]/g, ' ')
    .replace(/([A-G])([mM])(?=\s*\d)/g, '$1$2')
}

const CHORD_CHUNK =
  /[A-G][#b♯♭]?(?:m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?/gi

/** Pull recognizable chords out of a noisy OCR chord row. */
export function salvageChordLine(line: string): string {
  const cleaned = normalizeChordOcrNoise(stripTamilNoise(line))
  const expanded = expandGluedChordsInLine(cleaned)
  const tokens: string[] = []
  for (const match of expanded.matchAll(CHORD_CHUNK)) {
    const repaired = repairChordToken(match[0])
    if (isChordToken(repaired)) tokens.push(repaired)
  }
  if (tokens.length > 0) return tokens.join(' ')
  return cleaned.trim()
}

function repairLyricSpacing(line: string): string {
  return line
    .replace(/\b([A-Za-z]{2,})\s+([a-z])\b/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim()
}

function lineLooksLikeEnglishLyric(trimmed: string): boolean {
  if (/[\u0B80-\u0BFF]/.test(trimmed)) return false
  const words = trimmed.split(/\s+/).filter(Boolean)
  if (words.length === 0) return false
  if (words.some((w) => w.length >= 4)) return true
  if (words.length < 3) return false
  return trimmed.replace(/[^A-Za-z']/g, '').length >= 12
}

function isProbablyChordRow(line: string): boolean {
  const trimmed = line.trim()
  if (lineLooksLikeEnglishLyric(trimmed)) return false
  const salvaged = salvageChordLine(trimmed)
  if (!salvaged) return false
  if (isChordOnlyLine(salvaged)) return true
  const tokens = salvaged.split(/\s+/).filter(Boolean)
  const chordish = tokens.filter((t) => isChordToken(t)).length
  return chordish >= 2 && chordish / tokens.length >= 0.5
}

/**
 * Strip Tamil hallucinations and repair chord rows on predominantly English charts.
 */
export function repairEnglishOcrChart(rawChart: string): string {
  if (!rawChart.trim() || chartHasSubstantialTamil(rawChart)) {
    return rawChart
  }

  const lines = rawChart.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('')
      continue
    }

    if (isChordOnlyLine(trimmed)) {
      const fixed = salvageChordLine(trimmed)
      out.push(fixed || stripTamilNoise(trimmed))
      continue
    }

    if (isProbablyChordRow(trimmed)) {
      out.push(salvageChordLine(trimmed))
      continue
    }

    const lyric = stripTamilNoise(trimmed)
    if (!lyric) continue
    if (/^(VERSE|CHORUS|BRIDGE|TAG|INTRO|OUTRO)\b/i.test(lyric)) {
      out.push(lyric)
      continue
    }
    if (lineLooksLikeEnglishLyric(lyric)) {
      out.push(repairLyricSpacing(lyric))
      continue
    }
    out.push(repairLyricSpacing(lyric))
  }

  return out.join('\n').trim()
}