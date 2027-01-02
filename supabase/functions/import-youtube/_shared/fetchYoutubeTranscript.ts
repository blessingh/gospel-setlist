import type { CaptionTrack } from './fetchYoutubePlayer.ts'

type Json3Event = { segs?: { utf8?: string }[] }

function pickCaptionTrack(tracks: CaptionTrack[]): CaptionTrack | null {
  if (!tracks.length) return null
  const preferTa =
    tracks.find((t) => t.languageCode === 'ta') ??
    tracks.find((t) => t.languageCode?.startsWith('ta'))
  const preferManualTa = tracks.find(
    (t) =>
      t.languageCode?.startsWith('ta') &&
      t.kind !== 'asr' &&
      t.kind !== 'speech_recognition',
  )
  const preferEn =
    tracks.find((t) => t.languageCode === 'en') ??
    tracks.find((t) => t.languageCode?.startsWith('en'))
  return (
    preferManualTa ??
    preferTa ??
    preferEn ??
    tracks.find((t) => t.kind !== 'asr') ??
    tracks[0]
  )
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\u00a0/g, ' ')
}

function linesFromJson3(body: string): string[] {
  let data: { events?: Json3Event[] }
  try {
    data = JSON.parse(body) as { events?: Json3Event[] }
  } catch {
    return []
  }
  const lines: string[] = []
  let buf = ''
  for (const ev of data.events ?? []) {
    for (const seg of ev.segs ?? []) {
      const piece = decodeEntities((seg.utf8 ?? '').replace(/\n/g, ' '))
      if (!piece || piece === '\n') continue
      if (piece.trim() === '[Music]' || piece.trim() === '[Applause]') continue
      buf += piece
      if (piece.includes('\n') || piece.endsWith(' ')) {
        const line = buf.replace(/\s+/g, ' ').trim()
        if (line) lines.push(line)
        buf = ''
      }
    }
  }
  const tail = buf.replace(/\s+/g, ' ').trim()
  if (tail) lines.push(tail)
  return collapseDuplicateLines(lines)
}

function linesFromXml(body: string): string[] {
  const lines: string[] = []
  const re = /<text[^>]*>([\s\S]*?)<\/text>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(body)) !== null) {
    const inner = decodeEntities(
      m[1].replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) =>
        String.fromCharCode(Number(n)),
      ),
    )
      .replace(/\s+/g, ' ')
      .trim()
    if (!inner || inner === '[Music]' || inner === '[Applause]') continue
    lines.push(inner)
  }
  return collapseDuplicateLines(lines)
}

function collapseDuplicateLines(lines: string[]): string[] {
  const out: string[] = []
  for (const line of lines) {
    const prev = out[out.length - 1]
    if (prev && prev === line) continue
    out.push(line)
  }
  return out
}

export async function fetchYoutubeTranscriptLines(
  tracks: CaptionTrack[],
): Promise<{ lines: string[]; languageCode?: string }> {
  const track = pickCaptionTrack(tracks)
  if (!track) {
    return { lines: [] }
  }

  const jsonUrl = track.baseUrl.includes('?')
    ? `${track.baseUrl}&fmt=json3`
    : `${track.baseUrl}?fmt=json3`

  const res = await fetch(jsonUrl, {
    headers: {
      'User-Agent':
        'GospelSetlistYoutubeImport/1.0 (+https://github.com/gospel-setlist)',
    },
  })

  if (!res.ok) {
    throw new Error(`Could not load captions (${res.status})`)
  }

  const body = await res.text()
  let lines = linesFromJson3(body)
  if (!lines.length) {
    lines = linesFromXml(body)
  }

  return { lines, languageCode: track.languageCode }
}

export function lyricsChartFromLines(lines: string[]): string {
  if (!lines.length) return ''
  return lines.join('\n').trim()
}