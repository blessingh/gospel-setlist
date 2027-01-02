import { bracketChartLinesToChart } from './bracketChartLines.ts'
import { decodeHtmlEntities, stripHtmlToText } from './htmlEntities.ts'
import { normalizeImportKeyLabel } from './normalizeImportKey.ts'

export interface ChordsForChristImport {
  titleEn?: string
  titleTa?: string
  key: string
  rawChart: string
  chordStyle: 'symbol'
  sourceUrl: string
}

function parseHeadings(html: string): { titleEn?: string; titleTa?: string } {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]
  if (!h1) return {}
  const text = stripHtmlToText(h1)
  const parts = text.split(/\s*\|\s*/)
  if (parts.length >= 2) {
    const left = parts[0]!.trim()
    const right = parts.slice(1).join('|').trim()
    const leftTamil = /[\u0B80-\u0BFF]/.test(left)
    const rightTamil = /[\u0B80-\u0BFF]/.test(right)
    if (leftTamil && !rightTamil) {
      return { titleTa: left, titleEn: right }
    }
    if (!leftTamil && rightTamil) {
      return { titleEn: left, titleTa: right }
    }
    return { titleTa: left, titleEn: right }
  }
  if (/[\u0B80-\u0BFF]/.test(text)) return { titleTa: text }
  return { titleEn: text }
}

function parseKeyFromMeta(html: string): string {
  const meta = html.match(/class="seo-song-meta"[^>]*>([\s\S]*?)<\/p>/i)?.[1]
  const text = stripHtmlToText(meta ?? '')
  const m = text.match(/\bKey\s+([A-G][#b]?(?:\s*(?:Major|Minor|min|maj))?)/i)
  return normalizeImportKeyLabel(m?.[1] ?? m?.[0]?.replace(/^Key\s+/i, '')) ??
    ''
}

function seoLyricsPlain(html: string): string {
  const block = html.match(
    /<article class="seo-lyrics"[^>]*>([\s\S]*?)<\/article>/i,
  )?.[1]
  if (!block) return ''
  let text = block
  text = text.replace(/<br\s*\/?>/gi, '\n')
  text = text.replace(/<[^>]+>/g, '')
  return decodeHtmlEntities(text).replace(/\r\n/g, '\n')
}

export function parseChordsForChristSongPage(
  html: string,
  sourceUrl: string,
): ChordsForChristImport {
  const lyricsPlain = seoLyricsPlain(html)
  if (!lyricsPlain.trim()) {
    throw new Error('Song chord sheet not found on ChordsforChrist')
  }
  const rawChart = bracketChartLinesToChart(lyricsPlain)
  if (!rawChart.trim()) {
    throw new Error('Could not parse chords from this ChordsforChrist page')
  }

  const { titleEn, titleTa } = parseHeadings(html)
  const key = parseKeyFromMeta(html) || 'C'

  return {
    titleEn,
    titleTa,
    key,
    rawChart,
    chordStyle: 'symbol',
    sourceUrl,
  }
}