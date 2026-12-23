import { buildChordLineFromSpans } from './chordLineFromSpans.ts'
import {
  decodeHtmlEntities,
  stripHtmlLyricFragment,
  stripHtmlToText,
} from './htmlEntities.ts'
import { chordLineLooksLikeLyricLeak } from './lyricChordLeak.ts'
import { normalizeWtChordSymbol } from './importChordTokens.ts'
import { normalizeImportKeyLabel } from './normalizeImportKey.ts'

const WT_HOST = 'worshiptogether.com'

export function isWorshipTogetherHost(host: string): boolean {
  return host.replace(/^www\./, '') === WT_HOST
}

export function assertWorshipTogetherUrl(url: URL): void {
  if (!isWorshipTogetherHost(url.hostname)) return
  const segments = url.pathname.split('/').filter(Boolean)
  if (segments[0] !== 'songs' || segments.length < 2) {
    throw new Error(
      'Use a Worship Together song URL, e.g. …/songs/the-first-noel-rend-collective/',
    )
  }
}

const WT_CHORD_IN_BAR_RE =
  /[A-G][#b]?(?:add\d+|sus\d*|m7|maj7|7|9|11|13|m|maj|min|dim|aug|[2-6])?(?:\/[A-G][#b]?m?)?/gi

/** INTRO bars like `|Gb / / Bbm | Absus / / / |` → spaced chord row. */
function formatWtBarChordLine(raw: string): string {
  const t = raw.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim()
  if (!/[|/]/.test(raw) && !/\s\/\s/.test(t)) {
    return normalizeWtChordSymbol(t)
  }
  const chords: string[] = []
  WT_CHORD_IN_BAR_RE.lastIndex = 0
  let match = WT_CHORD_IN_BAR_RE.exec(t)
  while (match) {
    const chord = normalizeWtChordSymbol(match[0]!)
    if (chord) chords.push(chord)
    match = WT_CHORD_IN_BAR_RE.exec(t)
  }
  if (chords.length > 0) return chords.join('   ')
  return normalizeWtChordSymbol(t.replace(/\s+/g, ''))
}

function chordFromNote(attrs: string, inner: string): string {
  const attrMatch = attrs.match(/data-original-chord="([^"]*)"/i)
  const raw = attrMatch?.[1] ?? inner
  const cleaned = decodeHtmlEntities(raw)
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned || /^&nbsp;?$/i.test(cleaned)) return ''
  if (/[|]/.test(cleaned) || /\s\/\s/.test(cleaned)) return cleaned
  return normalizeWtChordSymbol(cleaned)
}

function normalizeSectionLabel(text: string): string | null {
  const t = text.replace(/\s+/g, ' ').trim()
  if (!t) return null
  if (/^verse\s+(\d+)/i.test(t)) {
    return `VERSE ${t.match(/\d+/)![0]}`
  }
  const sectionColon = t.replace(/:+\s*$/, '').trim()
  if (sectionColon !== t) {
    return normalizeSectionLabel(sectionColon)
  }
  if (/^chorus\s*\d*\s*:?\s*$/i.test(t)) {
    const n = t.match(/\d+/)?.[0]
    return n ? `CHORUS ${n}` : 'CHORUS'
  }
  if (/^verse\s*\d*\s*:?\s*$/i.test(t)) {
    const n = t.match(/\d+/)?.[0]
    return n ? `VERSE ${n}` : 'VERSE 1'
  }
  if (/^pre-?chorus\s*\d*$/i.test(t)) return 'PRE-CHORUS'
  if (/^half-?chorus$/i.test(t)) return 'HALF-CHORUS'
  if (/^repeat\s+chorus$/i.test(t)) return 'CHORUS'
  if (/^repeat\s+pre-?chorus\s*\d*$/i.test(t)) return 'PRE-CHORUS'
  if (/^intro\s*\d*$/i.test(t)) return 'INTRO'
  if (/^outro\s*\d*$/i.test(t)) return 'OUTRO'
  if (/^bridge\s*\d*$/i.test(t)) return 'BRIDGE'
  if (/^tag\s*\d*$/i.test(t)) return 'TAG'
  if (/^ending\s*\d*$/i.test(t)) return 'ENDING'
  if (/^instrumental\s*\d*$/i.test(t)) return 'INSTRUMENTAL'
  return null
}

function extractChordProLineBlocks(html: string): string[] {
  const start = html.indexOf('<div class="chord-pro-line">')
  if (start < 0) return []

  const endMarkers = [
    html.indexOf('<p id="chordsDownload">', start),
    html.indexOf('<div class="t-song-details__meta', start),
    html.indexOf('Writer(s):', start),
  ].filter((n) => n > start)
  const end = endMarkers.length > 0 ? Math.min(...endMarkers) : html.length
  const block = html.slice(start, end)

  const lines: string[] = []
  const parts = block.split(/<div class="chord-pro-line">/i).slice(1)
  for (const part of parts) {
    const close = findChordProLineClose(part)
    lines.push(part.slice(0, close))
  }
  return lines
}

/** Close of outer chord-pro-line (nested divs inside segments). */
function findChordProLineClose(fragment: string): number {
  let depth = 0
  let i = 0
  while (i < fragment.length) {
    const open = fragment.indexOf('<div', i)
    const close = fragment.indexOf('</div>', i)
    if (close < 0) return fragment.length
    if (open >= 0 && open < close) {
      depth += 1
      i = open + 4
      continue
    }
    depth -= 1
    if (depth < 0) return close
    i = close + 6
  }
  return fragment.length
}

function parseOneSegment(chunk: string): { chord: string; lyric: string } {
  const noteMatch = chunk.match(
    /<div class="chord-pro-note"([^>]*)>([\s\S]*?)<\/div>/i,
  )
  const lyricMatch = chunk.match(
    /<div class="chord-pro-lyric">([\s\S]*?)<\/div>/i,
  )
  return {
    chord: noteMatch ? chordFromNote(noteMatch[1]!, noteMatch[2]!) : '',
    lyric: lyricMatch
      ? stripHtmlLyricFragment(lyricMatch[1]!).replace(/\r/g, '')
      : '',
  }
}

function parseSegments(lineHtml: string): Array<{ chord: string; lyric: string }> {
  return lineHtml
    .split(/<div class="chord-pro-segment">/i)
    .slice(1)
    .map((chunk) => parseOneSegment(chunk))
    .filter((s) => s.chord || s.lyric.trim())
}

function parseChordProChart(html: string): string {
  const out: string[] = []

  for (const lineHtml of extractChordProLineBlocks(html)) {
    const segments = parseSegments(lineHtml)
    if (segments.length === 0) continue

    const lyrics = segments.map((s) => s.lyric).join('')
    const section = normalizeSectionLabel(lyrics.trim())
    const hasChords = segments.some((s) => s.chord && !/^&nbsp;?$/i.test(s.chord))

    if (section && !hasChords) {
      out.push(section)
      continue
    }

    const chordOnlyLine = segments
      .map((s) => s.chord)
      .filter((c) => c && c !== '|')
      .join(' ')
      .trim()

    const lyricLine = segments
      .map((s) => s.lyric)
      .join('')
      .replace(/\s+/g, ' ')
      .trim()

    if (!lyricLine && chordOnlyLine) {
      out.push(formatWtBarChordLine(chordOnlyLine))
      continue
    }

    if (!lyricLine && !chordOnlyLine) continue

    const spans: Array<{ lyricIndex: number; chord: string }> = []
    let lyric = ''
    for (const seg of segments) {
      if (seg.chord) {
        spans.push({ lyricIndex: lyric.length, chord: seg.chord })
      }
      lyric += seg.lyric
    }

    const lyricTrimmed = lyric.replace(/[ \t]+/g, ' ').trimEnd()
    if (!lyricTrimmed.trim()) continue

    const chordRow =
      spans.length > 0 ? buildChordLineFromSpans(spans, lyric) : ''
    if (
      chordRow.trim() &&
      chordLineLooksLikeLyricLeak(chordRow, lyricTrimmed.trim())
    ) {
      /* lyric-only WT row — bogus per-syllable chord scrape */
    } else if (chordRow.trim()) {
      out.push(chordRow)
    }
    out.push(lyricTrimmed)
  }

  return out.join('\n').trim()
}

function parseTitle(html: string): string {
  const h1 = html.match(/<h1[^>]*class="[^"]*t-song-details__title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i)
    ?? html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
  if (h1?.[1]) {
    return stripHtmlToText(h1[1]).replace(/\s+/g, ' ').trim()
  }
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]
  return (
    title
      ?.replace(/\s*\|\s*Worship Together\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim() ?? 'Imported song'
  )
}

function parseKey(html: string): string | undefined {
  const m =
    html.match(/id="chordPro"[^>]*data-original-key="([^"]+)"/i) ??
    html.match(/data-original-key="([^"]+)"/i) ??
    html.match(/Original Key:\s*<\/[^>]+>\s*([^<\n]+)/i)
  if (!m?.[1]) return undefined
  return normalizeImportKeyLabel(m[1].trim())
}

export function parseWorshipTogetherChordPage(
  html: string,
  sourceUrl: string,
): {
  titleEn: string
  key?: string
  rawChart: string
  chordStyle: 'symbol'
  sourceUrl: string
} {
  const rawChart = parseChordProChart(html)
  if (!rawChart) {
    throw new Error(
      'Could not read chords from this Worship Together page (chart may be login-only).',
    )
  }

  const titleEn = parseTitle(html)
  const key = parseKey(html)

  return {
    titleEn,
    key,
    rawChart,
    chordStyle: 'symbol',
    sourceUrl,
  }
}