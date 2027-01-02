const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

export type CaptionTrack = {
  baseUrl: string
  languageCode?: string
  name?: { simpleText?: string }
  kind?: string
}

export type YoutubePlayerPayload = {
  videoId: string
  title: string
  description: string
  captionTracks: CaptionTrack[]
}

function extractPlayerResponseJson(html: string): Record<string, unknown> | null {
  const marker = 'ytInitialPlayerResponse'
  const idx = html.indexOf(marker)
  if (idx < 0) return null
  const start = html.indexOf('{', idx)
  if (start < 0) return null

  let depth = 0
  let inString = false
  let escape = false
  for (let i = start; i < html.length; i++) {
    const ch = html[i]
    if (inString) {
      if (escape) escape = false
      else if (ch === '\\') escape = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, i + 1)) as Record<string, unknown>
        } catch {
          return null
        }
      }
    }
  }
  return null
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null
}

function textFromRuns(runs: unknown): string {
  if (!Array.isArray(runs)) return ''
  return runs
    .map((r) => {
      const o = asRecord(r)
      return typeof o?.text === 'string' ? o.text : ''
    })
    .join('')
}

export async function fetchYoutubePlayer(
  videoId: string,
): Promise<YoutubePlayerPayload> {
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}&hl=en`
  const res = await fetch(watchUrl, {
    headers: {
      'User-Agent': UA,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9,ta;q=0.8',
    },
    redirect: 'follow',
  })

  if (!res.ok) {
    throw new Error(`Could not load YouTube page (${res.status})`)
  }

  const html = await res.text()
  const player = extractPlayerResponseJson(html)
  if (!player) {
    throw new Error('Could not read video metadata from YouTube')
  }

  const videoDetails = asRecord(player.videoDetails)
  const title =
    typeof videoDetails?.title === 'string' ? videoDetails.title.trim() : ''
  const description =
    typeof videoDetails?.shortDescription === 'string'
      ? videoDetails.shortDescription
      : ''

  const captions = asRecord(player.captions)
  const tracklist = asRecord(captions?.playerCaptionsTracklistRenderer)
  const tracksRaw = tracklist?.captionTracks
  const captionTracks: CaptionTrack[] = []
  if (Array.isArray(tracksRaw)) {
    for (const t of tracksRaw) {
      const tr = asRecord(t)
      if (typeof tr?.baseUrl !== 'string') continue
      captionTracks.push({
        baseUrl: tr.baseUrl,
        languageCode:
          typeof tr.languageCode === 'string' ? tr.languageCode : undefined,
        kind: typeof tr.kind === 'string' ? tr.kind : undefined,
        name: asRecord(tr.name) as CaptionTrack['name'],
      })
    }
  }

  return { videoId, title, description, captionTracks }
}

/** Fallback title from HTML og:title when player JSON is sparse. */
export function titleFromOgHtml(html: string): string {
  const m = html.match(
    /<meta\s+property="og:title"\s+content="([^"]+)"/i,
  )
  return m ? decodeHtmlEntities(m[1]).trim() : ''
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

export { textFromRuns }