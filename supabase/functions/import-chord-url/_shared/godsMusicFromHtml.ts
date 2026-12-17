import {
  decodeHtmlEntities,
  stripHtmlLyricFragment,
  stripHtmlToText,
} from './htmlEntities.ts'
import { normalizeImportKeyLabel } from './normalizeImportKey.ts'
import { parseAnchoredChordLine } from './parseAnchoredChordLine.ts'

/** Worship headings on the site: `<p><strong>Verse</strong></p>` (not dashed rules). */
const GODS_MUSIC_SECTION_HEADING =
  /^(intro|outro|verse\s*\d*|chorus|bridge|pre-?chorus|hook|instrumental|tag|ending)(\s*\(\d+x?\))?$/i

const CHORD_SUP_RE =
  /<sup class="chord"[^>]*>([\s\S]*?)<\/sup>/gi

function parseChordSupParagraphInner(
  inner: string,
): { chordLine: string; lyricLine: string } | null {
  return parseAnchoredChordLine(
    inner,
    CHORD_SUP_RE,
    (m) => m[1]!,
    stripHtmlLyricFragment,
  )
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
      const heading = normalizeSectionHeading(stripHtmlToText(inner))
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

/** `(D – Minor)`, `(F - Minor)`, `(A Major)` in page copy or meta. */
function parseGodsMusicScalePhrase(text: string): string | null {
  const decoded = decodeHtmlEntities(text)
  const m = decoded.match(
    /\(([A-G][#b♯♭]?)\s*[-–—]?\s*(Major|Minor)\)/i,
  )
  if (!m) return null
  return normalizeImportKeyLabel(`${m[1]!} ${m[2]!}`)
}

function parseGodsMusicKey(html: string): string {
  const strongBlurb = html.match(
    /<strong>([^<]*Keyboard Chords[^<]*)<\/strong>/i,
  )?.[1]
  if (strongBlurb) {
    const k = parseGodsMusicScalePhrase(strongBlurb)
    if (k) return k
  }

  const introPara = html.match(
    /<p>\s*<strong>[^<]*Keyboard Chords[^<]*<\/strong>\s*<\/p>/i,
  )?.[0]
  if (introPara) {
    const k = parseGodsMusicScalePhrase(introPara)
    if (k) return k
  }

  const desc = html.match(/<meta name="description" content="([^"]+)"/i)?.[1]
  if (desc) {
    const fromDesc = parseGodsMusicScalePhrase(desc)
    if (fromDesc) return fromDesc
  }

  const h1Block = html.match(
    /<h1 class="song-page__title"[^>]*>([\s\S]*?)<\/h1>/i,
  )?.[1]
  if (h1Block) {
    const fromTitle = parseGodsMusicScalePhrase(h1Block)
    if (fromTitle) return fromTitle
  }

  const keyLine = html.match(
    /class="[^"]*song-key[^"]*"[^>]*>\s*([A-G][#b]?m?)\s*</i,
  )?.[1]
  const fromWidget = normalizeImportKeyLabel(keyLine)
  if (fromWidget) return fromWidget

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