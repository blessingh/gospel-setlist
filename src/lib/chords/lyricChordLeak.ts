import { isChordToken } from './chordLineDetect'
import { lineContainsLyricScript } from './chordSymbols'

function lineLooksLikeEnglishLyric(trimmed: string): boolean {
  if (lineContainsLyricScript(trimmed)) return false
  const words = trimmed.split(/\s+/).filter(Boolean)
  if (words.length < 2) return false
  return trimmed.replace(/[^A-Za-z']/g, '').length >= 10
}

/** Tiny roots scraped from English words (Christ → C, birth → B, whose → e, …). */
function isLyricScrapeChordToken(token: string): boolean {
  const t = token.trim()
  if (!t) return false
  if (/^em$/i.test(t)) return true
  if (/^[A-Ga-g]$/.test(t)) return true
  return false
}

function hasSubstantialChordSymbol(token: string): boolean {
  const t = token.trim()
  if (!isChordToken(t) || isLyricScrapeChordToken(t)) return false
  if (/[#b♯♭\/\d]/.test(t)) return true
  return t.length > 2
}

/**
 * Chord row that is really lyric letters mistaken for chords (WT/OCR/ALL CAPS paste).
 * Example: `C  e  B e  em a d  e e` above `Christ whose birth the angels sing`.
 */
/** Next non-empty line that is not a section label or another chord row. */
export function findFollowingLyricLine(
  lines: string[],
  chordLineIndex: number,
): string | null {
  for (let j = chordLineIndex + 1; j < lines.length; j++) {
    const trimmed = lines[j]!.trim()
    if (!trimmed) continue
    if (/^(INTRO|OUTRO|VERSE|CHORUS|BRIDGE|PRE-?CHORUS|TAG|HOOK|INSTRUMENTAL|ENDING)/i.test(trimmed)) {
      return null
    }
    return lines[j]!
  }
  return null
}

export function shouldDropLyricLeakChordRow(
  chordLine: string,
  lines: string[],
  chordLineIndex: number,
): boolean {
  const follow = findFollowingLyricLine(lines, chordLineIndex)
  if (!follow?.trim()) return false
  return chordLineLooksLikeLyricLeak(chordLine, follow.trim())
}

export function chordLineLooksLikeLyricLeak(
  chordLine: string,
  lyricLine: string,
): boolean {
  const chords = chordLine.trim()
  const lyric = lyricLine.trim()
  if (!chords || !lyric) return false
  if (!lineLooksLikeEnglishLyric(lyric)) return false

  const tokens = chords.split(/\s+/).filter(Boolean)
  if (tokens.length < 4) return false

  const scrapeLike = tokens.filter(isLyricScrapeChordToken).length
  if (scrapeLike / tokens.length < 0.65) return false

  const substantial = tokens.filter(hasSubstantialChordSymbol).length
  if (substantial > 0) return false

  const lyricWords = lyric.split(/\s+/).filter(Boolean)
  if (tokens.length > lyricWords.length * 2) return true

  return tokens.length >= lyricWords.length
}