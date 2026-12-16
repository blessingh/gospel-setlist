import { buildChordLineFromSpans } from './chordLineFromSpans.ts'

export interface TamilChristianSongsImport {
  titleEn: string
  titleTa?: string
  key: string
  rawChart: string
  chordStyle: 'symbol'
  sourceUrl: string
}

const ALLOWED_HOSTS = new Set([
  'tamilchristiansongs.in',
  'tamilchristiansongs.org',
  'christsongs.in',
  'christsongs.org',
  'thegodsmusic.com',
])

export function assertAllowedChordImportUrl(urlString: string): URL {
  let url: URL
  try {
    url = new URL(urlString.trim())
  } catch {
    throw new Error('Invalid URL')
  }
  if (url.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are supported')
  }
  const host = url.hostname.replace(/^www\./, '')
  if (!ALLOWED_HOSTS.has(host)) {
    throw new Error(
      'This host is not supported yet. Use tamilchristiansongs.in or thegodsmusic.com chord pages.',
    )
  }
  if (!/\/chords\//i.test(url.pathname)) {
    throw new Error('URL must be a /chords/… page')
  }
  return url
}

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

const CHORD_ANCHOR_RE =
  /<span class="chord-anchor"><span class="chord-stack"><span class="chord-name" data-chord="([^"]+)">[^<]*<\/span><\/span><\/span>/g

function parseLineSpanInner(inner: string): { chordLine: string; lyricLine: string } | null {
  const chords: Array<{ lyricIndex: number; chord: string }> = []
  let lyric = ''
  let lastIndex = 0
  CHORD_ANCHOR_RE.lastIndex = 0
  let match = CHORD_ANCHOR_RE.exec(inner)
  while (match) {
    const textBefore = inner.slice(lastIndex, match.index)
    lyric += stripTags(textBefore)
    chords.push({ lyricIndex: lyric.length, chord: match[1]! })
    lastIndex = match.index + match[0].length
    match = CHORD_ANCHOR_RE.exec(inner)
  }
  lyric += stripTags(inner.slice(lastIndex))
  const lyricLine = lyric.trim()
  if (!lyricLine || chords.length === 0) return null
  const chordLine = buildChordLineFromSpans(chords, lyric)
  return { chordLine, lyricLine }
}

function extractChordDisplayBlock(html: string, id: string): string | null {
  const re = new RegExp(
    `<div class="chord-content" id="${id}"[^>]*>([\\s\\S]*?)</div>\\s*(?:<div|$)`,
    'i',
  )
  const m = html.match(re)
  if (m?.[1]) return m[1]
  const re2 = new RegExp(
    `<div class="chord-content" id="${id}"[^>]*>([\\s\\S]*?)</div>`,
    'i',
  )
  return re2.match(html)?.[1] ?? null
}

/** Dashed break between &lt;p&gt; blocks (tamilchristiansongs sheet layout). */
const SECTION_RULE_LINE = '---'

function pushParagraphSectionGap(out: string[]) {
  out.push(SECTION_RULE_LINE)
}

function parseChordDisplayHtml(displayHtml: string): string {
  const out: string[] = []
  const paragraphs = displayHtml.match(/<p>[\s\S]*?<\/p>/gi) ?? []
  const lineSpanRe =
    /<span class="chords-line-(?:even|odd)(?![^"]*chords-line-en)[^"]*has-chords[^"]*"[^>]*>([\s\S]*?)(?=<span class="chords-line-|<\/p>)/gi

  for (let pi = 0; pi < paragraphs.length; pi++) {
    const p = paragraphs[pi]!
    let addedInParagraph = false
    lineSpanRe.lastIndex = 0
    let sm: RegExpExecArray | null
    while ((sm = lineSpanRe.exec(p)) !== null) {
      const pair = parseLineSpanInner(sm[1]!)
      if (pair) {
        out.push(pair.chordLine)
        out.push(pair.lyricLine)
        addedInParagraph = true
      }
    }
    if (addedInParagraph) {
      let hasLaterParagraph = false
      for (let pj = pi + 1; pj < paragraphs.length; pj++) {
        lineSpanRe.lastIndex = 0
        if (lineSpanRe.test(paragraphs[pj]!)) {
          hasLaterParagraph = true
          break
        }
      }
      if (hasLaterParagraph) pushParagraphSectionGap(out)
    }
  }
  return out.join('\n').trim()
}

function parseJsonLdMeta(html: string): {
  titleEn?: string
  titleTa?: string
  key?: string
} {
  const scripts = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi,
  )
  if (!scripts) return {}
  for (const block of scripts) {
    const jsonText = block.replace(/<\/?script[^>]*>/gi, '')
    try {
      const data = JSON.parse(jsonText) as {
        '@graph'?: Array<Record<string, unknown>>
      }
      const graph = data['@graph'] ?? []
      const comp = graph.find((n) => n['@type'] === 'MusicComposition') as
        | Record<string, unknown>
        | undefined
      if (!comp) continue
      const name = String(comp.name ?? '')
      const titleEn = name.replace(/\s+Chords\s*$/i, '').trim()
      const titleTa =
        typeof comp.alternateName === 'string'
          ? comp.alternateName.trim()
          : undefined
      const key =
        typeof comp.musicalKey === 'string' ? comp.musicalKey.trim() : undefined
      return { titleEn: titleEn || undefined, titleTa, key }
    } catch {
      continue
    }
  }
  return {}
}

function parseTitleFromHtml(html: string): string | undefined {
  const m = html.match(/<title>([^<]+)<\/title>/i)
  if (!m) return undefined
  return m[1]
    .split('-')[0]
    ?.replace(/\s+Chords\s*$/i, '')
    .trim()
}

function parseKeyFromContent(html: string): string | undefined {
  const m = html.match(
    /id="chord-display"[^>]*data-(?:original-scale|song-key)="([A-G][#b]?)"/i,
  )
  return m?.[1]
}

export function parseTamilChristianSongsChordPage(
  html: string,
  sourceUrl: string,
): TamilChristianSongsImport {
  const display =
    extractChordDisplayBlock(html, 'chord-display') ??
    extractChordDisplayBlock(html, 'chord-display-merge')
  if (!display) {
    throw new Error('Could not find chord chart on this page')
  }

  const rawChart = parseChordDisplayHtml(display)
  if (!rawChart.trim()) {
    throw new Error('Chord chart was empty on this page')
  }

  const meta = parseJsonLdMeta(html)
  const titleEn = meta.titleEn ?? parseTitleFromHtml(html) ?? 'Imported song'
  const key = meta.key ?? parseKeyFromContent(html) ?? 'C'

  return {
    titleEn,
    titleTa: meta.titleTa,
    key,
    rawChart,
    chordStyle: 'symbol',
    sourceUrl,
  }
}