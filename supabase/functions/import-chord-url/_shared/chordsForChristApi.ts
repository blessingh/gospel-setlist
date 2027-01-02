import { bracketChartLinesToChart } from './bracketChartLines.ts'
import { normalizeImportKeyLabel } from './normalizeImportKey.ts'

export type ChordsForChristApiSong = {
  title?: string
  tamil?: string
  key?: string
  lyrics?: string
}

const API_URL = 'https://chordsforchrist.com/api/songs.php'
const FETCH_UA =
  'GospelSetlistChordImport/1.0 (+https://github.com/gospel-setlist)'

function normTitle(s: string): string {
  return decodeURIComponent(s)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function englishTitleFromRecord(song: ChordsForChristApiSong): string | undefined {
  const title = (song.title ?? '').trim()
  const tamil = (song.tamil ?? '').trim()
  if (!title) return undefined
  if (tamil && title.startsWith(tamil)) {
    const rest = title.slice(tamil.length).replace(/^\s*\|\s*/, '').trim()
    return rest || undefined
  }
  if (!/[\u0B80-\u0BFF]/.test(title)) return title
  const pipe = title.split(/\s*\|\s*/)
  if (pipe.length >= 2 && !/[\u0B80-\u0BFF]/.test(pipe[1]!)) return pipe[1]!.trim()
  return title
}

function songLyricsToChart(lyrics: string): string {
  const marker = '\n[Chord sheet]\n'
  const idx = lyrics.indexOf(marker)
  const body = idx >= 0 ? lyrics.slice(0, idx) : lyrics
  if (body.includes('[')) {
    return bracketChartLinesToChart(body)
  }
  return body.trimEnd()
}

export function matchChordsForChristSong(
  songs: ChordsForChristApiSong[],
  titleHint: string,
): ChordsForChristApiSong | null {
  const want = normTitle(titleHint)
  if (!want) return null

  for (const s of songs) {
    if (normTitle(s.tamil ?? '') === want) return s
    if (normTitle(s.title ?? '') === want) return s
  }

  for (const s of songs) {
    const tamil = normTitle(s.tamil ?? '')
    const title = normTitle(s.title ?? '')
    if (tamil && (tamil.includes(want) || want.includes(tamil))) return s
    if (title && (title.includes(want) || want.includes(title))) return s
  }

  return null
}

let apiCache: { at: number; songs: ChordsForChristApiSong[] } | null = null
const CACHE_MS = 5 * 60 * 1000

async function loadSongs(): Promise<ChordsForChristApiSong[]> {
  const now = Date.now()
  if (apiCache && now - apiCache.at < CACHE_MS) {
    return apiCache.songs
  }
  const res = await fetch(API_URL, {
    headers: { 'User-Agent': FETCH_UA, Accept: 'application/json' },
  })
  if (!res.ok) {
    throw new Error(`ChordsforChrist catalog unavailable (${res.status})`)
  }
  const songs = (await res.json()) as ChordsForChristApiSong[]
  if (!Array.isArray(songs)) {
    throw new Error('ChordsforChrist catalog response invalid')
  }
  apiCache = { at: now, songs }
  return songs
}

export async function importFromChordsForChristApi(titleHint: string) {
  const songs = await loadSongs()
  const song = matchChordsForChristSong(songs, titleHint)
  if (!song?.lyrics?.trim()) return null

  const rawChart = songLyricsToChart(song.lyrics)
  if (!rawChart.trim()) return null

  return {
    titleTa: song.tamil?.trim() || undefined,
    titleEn: englishTitleFromRecord(song),
    key: normalizeImportKeyLabel(song.key) ?? 'C',
    rawChart,
    chordStyle: 'symbol' as const,
  }
}