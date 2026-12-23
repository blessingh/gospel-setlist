/** Match `src/lib/chords/lyricChordLeak.ts` — edge import cannot import from src. */

function lineLooksLikeEnglishLyric(trimmed: string): boolean {
  if (/[\u0B80-\u0BFF\u0900-\u097F\u0C80-\u0CFF]/.test(trimmed)) return false
  const words = trimmed.split(/\s+/).filter(Boolean)
  if (words.length < 2) return false
  return trimmed.replace(/[^A-Za-z']/g, '').length >= 10
}

function isLyricScrapeChordToken(token: string): boolean {
  const t = token.trim()
  if (!t) return false
  if (/^em$/i.test(t)) return true
  if (/^[A-Ga-g]$/.test(t)) return true
  return false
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

  const lyricWords = lyric.split(/\s+/).filter(Boolean)
  if (tokens.length > lyricWords.length * 2) return true
  return tokens.length >= lyricWords.length
}