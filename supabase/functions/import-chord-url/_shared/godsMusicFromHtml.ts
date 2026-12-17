import { buildChordLineFromSpans } from './chordLineFromSpans.ts'

/** Worship headings on the site: `<p><strong>Verse</strong></p>` (not dashed rules). */
const GODS_MUSIC_SECTION_HEADING =
  /^(intro|outro|verse\s*\d*|chorus|bridge|pre-?chorus|hook|instrumental|tag|ending)(\s*\(\d+x?\))?$/i

const CHORD_SUP_RE =
  /<sup class="chord"[^>]*>([^<]*)<\/sup>/gi

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ''))
}

function parseChordSupParagraphInner(
  inner: string,
): { chordLine: string; lyricLine: string } | null {
  const chords: Array<{ lyricIndex: number; chord: string }> = []
  let lyric = ''
  let lastIndex = 0
  CHORD_SUP_RE.lastIndex = 0
  let match = CHORD_SUP_RE.exec(inner)
  while (match) {
    const textBefore = inner.slice(lastIndex, match.index)
    lyric += stripTags(textBefore)
    const chord = match[1]!.trim().replace(/\s+/g, '')
    if (chord) chords.push({ lyricIndex: lyric.length, chord })
    lastIndex = match.index + match[0].length
    match = CHORD_SUP_RE.exec(inner)
  }
  lyric += stripTags(inner.slice(lastIndex))
  const lyricLine = lyric.trim()
  if (!lyricLine || chords.length === 0) return null
  const chordLine = buildChordLineFromSpans(chords, lyric)
  return { chordLine, lyricLine }
}

function extractTamilChordsBlock(html: string): string | null {
  const m = html.match(
    /<div id="chordsContentTamil"[^>]*>([\s\S]*?)<\/div>/i,
  )
  return m?.[1] ?? null
}

function tamilChordBlockOnly(blockHtml: string): string {
  const english = blockHtml.search(/<h2[^>]*>[^<]*\bEnglish\b/i)
  return (english >= 0 ? blockHtml.slice(0, english) : blockHtml).trim()
}

function normalizeSectionHeading(text: string): string | null {
  const trimmed = text.trim()
  if (!GODS_MUSIC_SECTION_HEADING.test(trimmed)) return null
  return trimmed.replace(/\s+/g, ' ').toUpperCase()
}

function parseGodsMusicChartHtml(blockHtml: string): string {
  const out: string[] = []
  const tamilHtml = tamilChordBlockOnly(blockHtml)
  const paragraphs = tamilHtml.match(/<p[^>]*>[\s\S]*?<\/p>/gi) ?? []

  for (const p of paragraphs) {
    if (!/class="chords_text"/i.test(p)) {
      const inner = p.replace(/^<p[^>]*>/i, '').replace(/<\/p>$/i, '')
      const heading = normalizeSectionHeading(stripTags(inner))
      if (heading) out.push(heading)
      continue
    }

    const inner = p.replace(/^<p[^>]*>/i, '').replace(/<\/p>$/i, '')
    const pair = parseChordSupParagraphInner(inner)
    if (!pair) continue
    out.push(pair.chordLine)
    out.push(pair.lyricLine)
  }
  return out.join('\n').trim()
}

function parseGodsMusicTitle(html: string): string {
  const h1 = html.match(/<h1 class="song-page__title"[^>]*>([^<]+)</i)?.[1]
  if (h1) {
    return h1
      .replace(/\s+Keyboard Chords\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]
  return (
    title
      ?.replace(/\s+Keyboard Chords\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim() ?? 'Imported song'
  )
}

function formatGodsMusicScale(major?: string, minor?: string): string | null {
  if (major) return major
  if (minor) return `${minor}m`
  return null
}

function parseGodsMusicKey(html: string): string {
  const desc = html.match(/<meta name="description" content="([^"]+)"/i)?.[1]
  if (desc) {
    const major = desc.match(/\(([A-G][#b]?) Major\)/i)?.[1]
    const minor = desc.match(/\(([A-G][#b]?) Minor\)/i)?.[1]
    const fromDesc = formatGodsMusicScale(major, minor)
    if (fromDesc) return fromDesc
  }

  const h1Block = html.match(/<h1 class="song-page__title"[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
  if (h1Block) {
    const major = h1Block.match(/\(([A-G][#b]?) Major\)/i)?.[1]
    const minor = h1Block.match(/\(([A-G][#b]?) Minor\)/i)?.[1]
    const fromTitle = formatGodsMusicScale(major, minor)
    if (fromTitle) return fromTitle
  }

  const fromStrong = html.match(
    /Keyboard Chords \(([A-G][#b]?) (Major|Minor)\)/i,
  )
  if (fromStrong) {
    return formatGodsMusicScale(
      fromStrong[2]!.toLowerCase() === 'major' ? fromStrong[1] : undefined,
      fromStrong[2]!.toLowerCase() === 'minor' ? fromStrong[1] : undefined,
    )!
  }

  const keyLine = html.match(
    /class="[^"]*song-key[^"]*"[^>]*>\s*([A-G][#b]?m?)\s*</i,
  )?.[1]
  if (keyLine) return keyLine

  return 'C'
}

function firstTamilTitleLine(chart: string): string | undefined {
  const line = chart.split('\n').find((l) => /[\u0B80-\u0BFF]/.test(l))
  if (!line) return undefined
  const words = line.trim().split(/\s+/).slice(0, 4).join(' ')
  return words || undefined
}

export function parseGodsMusicChordPage(html: string, sourceUrl: string) {
  const block = extractTamilChordsBlock(html)
  if (!block) {
    throw new Error('Could not find Tamil chord chart on this page')
  }
  const rawChart = parseGodsMusicChartHtml(block)
  if (!rawChart.trim()) {
    throw new Error('Chord chart was empty on this page')
  }
  const titleEn = parseGodsMusicTitle(html)
  return {
    titleEn,
    titleTa: firstTamilTitleLine(rawChart),
    key: parseGodsMusicKey(html),
    rawChart,
    chordStyle: 'symbol' as const,
    sourceUrl,
  }
}