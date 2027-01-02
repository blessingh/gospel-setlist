/** Extract a YouTube video id from a watch / youtu.be / shorts URL. */
export function parseYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed

  try {
    const href = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`
    const u = new URL(href)
    const host = u.hostname.replace(/^www\./, '').toLowerCase()

    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\//, '').split(/[/?#]/)[0]
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com'
    ) {
      if (u.pathname === '/watch') {
        const id = u.searchParams.get('v')
        return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
      }
      const embed = u.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})/)
      if (embed) return embed[1]
      const shorts = u.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{11})/)
      if (shorts) return shorts[1]
    }
  } catch {
    return null
  }

  return null
}

export function assertYoutubeWatchUrl(input: string): string {
  const id = parseYoutubeVideoId(input)
  if (!id) {
    throw new Error(
      'Paste a valid YouTube link (watch, youtu.be, or shorts) or an 11-character video id.',
    )
  }
  return `https://www.youtube.com/watch?v=${id}`
}