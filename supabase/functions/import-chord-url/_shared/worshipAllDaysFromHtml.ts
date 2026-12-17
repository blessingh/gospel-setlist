import { buildChordLineFromSpans } from './chordLineFromSpans.ts'
import { normalizeImportKeyLabel, parseKeyFromHtmlMeta } from './normalizeImportKey.ts'

const WAD_HOSTS = new Set(['worshipalldays.com'])

export function isWorshipAllDaysHost(host: string): boolean {
  return WAD_HOSTS.has(host.replace(/^www\./, ''))
}

export function assertWorshipAllDaysUrl(url: URL): void {
  if (!isWorshipAllDaysHost(url.hostname)) return
  const segments = url.pathname.split('/').filter(Boolean)
  if (segments.length !== 1) {
    throw new Error(
      'Use a Worship All Days song page URL (one slug), e.g. …/idhuvarai-nadathi-john-jebaraj/',
    )
  }
  const slug = segments[0]!.toLowerCase()
  const blocked = new Set([
    'category',
    'tag',
    'author',
    'page',
    'blog',
    'feed',
    'wp-content',
    'about-us',
    'contact-us',
  ])
  if (blocked.has(slug)) {
    throw new Error('This Worship All Days URL is not a song page.')
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCharCode(parseInt(h, 16)),
    )
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ''))
}

function isWadMetaLine(text: string): boolean {
  const t = text.replace(/\s+/g, ' ').trim()
  if (!t) return true
  if (/^(key|beat|transpose|current\s*key)/i.test(t)) return true
  if (/^transpose\s*[+-]/i.test(t)) return true
  if (/^current\s*key:\s*\^?$/i.test(t)) return true
  return false
}

function normalizeSectionLabel(text: string): string | null {
  const t = text.replace(/\s+/g, ' ').trim()
  if (!t) return null
  if (/^verse\s*:\s*(\d+)/i.test(t)) {
    return `VERSE ${t.match(/\d+/)![0]}`
  }
  if (/^verse\s+(\d+)/i.test(t)) return `VERSE ${t.match(/\d+/)![0]}`
  if (/^chorus\s*:?$/i.test(t)) return 'CHORUS'
  if (/^pre-?chorus\s*:?$/i.test(t)) return 'PRE-CHORUS'
  if (/^intro\s*:?$/i.test(t)) return 'INTRO'
  if (/^outro\s*:?$/i.test(t)) return 'OUTRO'
  if (/^bridge\s*:?$/i.test(t)) return 'BRIDGE'
  if (/^—+$/.test(t) || /^-+$/.test(t)) return '---'
  return null
}

function parseVerseLineTable(tableHtml: string): { chordLine: string; lyricLine: string } | null {
  const chordCells = [
    ...tableHtml.matchAll(/<td class="chords">([\s\S]*?)<\/td>/gi),
  ].map((m) => stripTags(m[1]!).replace(/\s+/g, '').trim())

  const lyricCells = [
    ...tableHtml.matchAll(/<td class="lyrics">([\s\S]*?)<\/td>/gi),
  ].map((m) => stripTags(m[1]!).replace(/\s+/g, ' ').trim())

  if (lyricCells.length === 0) return null

  const lyricsOnly = lyricCells.join(' ').replace(/[.…\s]/g, '')
  if (!lyricsOnly || /^x\d+$/i.test(lyricsOnly)) return null

  const spans: Array<{ lyricIndex: number; chord: string }> = []
  let lyricLine = ''

  for (let i = 0; i < lyricCells.length; i++) {
    const part = lyricCells[i]!
    if (i > 0) lyricLine += ' '
    const chord = chordCells[i] ?? ''
    if (chord && chord !== '…' && chord !== '....') {
      spans.push({ lyricIndex: lyricLine.length, chord })
    }
    lyricLine += part
  }

  const lyricLineTrimmed = lyricLine.trim()
  if (!lyricLineTrimmed || !/[^\s.…]/.test(lyricLineTrimmed)) return null

  const chordLine = spans.length > 0
    ? buildChordLineFromSpans(spans, lyricLineTrimmed)
    : ''
  if (!chordLine && !/[\u0B80-\u0BFF]/.test(lyricLineTrimmed)) return null

  return { chordLine, lyricLine: lyricLineTrimmed }
}

function pickTamilChordTabHtml(html: string): string {
  const tabs =
    html.match(
      /<div id='tab-id-\d+-content'[^>]*>[\s\S]*?<\/div>\s*<\/section>/gi,
    ) ?? []

  let best = ''
  let bestScore = 0

  for (const tab of tabs) {
    const tableCount = (tab.match(/class="verse-line"/gi) ?? []).length
    const tamil = /[\u0B80-\u0BFF]/.test(stripTags(tab)) ? 1 : 0
    const score = tableCount * 10 + tamil * 50
    if (score > bestScore) {
      bestScore = score
      best = tab
    }
  }

  return best
}

function parseWadChordTabHtml(tabHtml: string): string {
  const out: string[] = []
  const tokens = tabHtml.split(
    /(<p class="lyrics">[\s\S]*?<\/p>|<table class="verse-line">[\s\S]*?<\/table>)/gi,
  )

  for (const token of tokens) {
    if (!token?.trim()) continue
    if (/^<p class="lyrics"/i.test(token)) {
      const plain = stripTags(token)
      if (isWadMetaLine(plain)) continue
      const label = normalizeSectionLabel(plain)
      if (label) out.push(label)
      continue
    }
    if (/^<table class="verse-line"/i.test(token)) {
      const pair = parseVerseLineTable(token)
      if (!pair) continue
      if (pair.chordLine) out.push(pair.chordLine)
      out.push(pair.lyricLine)
    }
  }

  const cleaned = out.filter((line) => {
    const t = line.trim()
    if (!t) return false
    if (isWadMetaLine(t)) return false
    if (/^current\s*key/i.test(t)) return false
    return true
  })
  return cleaned.join('\n').trim()
}

function parseWadTitle(html: string): { titleEn: string; titleTa?: string } {
  const h1 = html.match(
    /<h1 class='main-title[^']*'[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i,
  )?.[1]
  const raw = stripTags(h1 ?? '')
    .replace(/\s*–\s*John Jebaraj\s*$/i, '')
    .replace(/\s*-\s*John Jebaraj\s*$/i, '')
    .trim()

  const parts = raw.split('|').map((p) => p.trim()).filter(Boolean)
  if (parts.length >= 2) {
    return { titleEn: parts[0]!, titleTa: parts[1] }
  }
  const titleTag = html.match(/<title>([^<]+)<\/title>/i)?.[1]
  const fromTitle = titleTag
    ?.replace(/\s+Song Chords.*$/i, '')
    .replace(/\s+Lyrics.*$/i, '')
    .trim()
  return { titleEn: parts[0] || fromTitle || 'Imported song' }
}

function parseWadKey(html: string, chordTabHtml: string): string {
  const fromMeta = parseKeyFromHtmlMeta(html)
  if (fromMeta) return fromMeta

  const tabText = stripTags(chordTabHtml)
  const keyLine = tabText.match(/\bKey:\s*([A-G][#b]?\s*(?:minor|major|min|maj)?m?)\b/i)?.[1]
  const fromTab = normalizeImportKeyLabel(keyLine)
  if (fromTab) return fromTab

  const intro = html.match(
    /Original Key of the[^<]*is in\s*<strong>([A-G][#b]?m?)<\/strong>/i,
  )?.[1]
  const fromIntro = normalizeImportKeyLabel(intro)
  if (fromIntro) return fromIntro

  return 'C'
}

function firstTamilLine(chart: string): string | undefined {
  const line = chart.split('\n').find((l) => /[\u0B80-\u0BFF]/.test(l))
  return line?.trim().slice(0, 80) || undefined
}

export function parseWorshipAllDaysChordPage(html: string, sourceUrl: string) {
  const chordTab = pickTamilChordTabHtml(html)
  if (!chordTab || !/class="verse-line"/i.test(chordTab)) {
    throw new Error('Could not find Tamil chord chart on this Worship All Days page')
  }

  const rawChart = parseWadChordTabHtml(chordTab)
  if (!rawChart.trim()) {
    throw new Error('Chord chart was empty on this page')
  }

  const { titleEn, titleTa } = parseWadTitle(html)
  const key = parseWadKey(html, chordTab)

  return {
    titleEn,
    titleTa: titleTa ?? firstTamilLine(rawChart),
    key,
    rawChart,
    chordStyle: 'symbol' as const,
    sourceUrl,
  }
}