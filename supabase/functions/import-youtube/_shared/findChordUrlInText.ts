const CHORD_URL_RE =
  /https?:\/\/(?:www\.)?(?:chordsforchrist\.com|tamilchristiansongs\.(?:in|org)|christsongs\.(?:in|org)|thegodsmusic\.com|worshipalldays\.com|worshiptogether\.com)[^\s)\]"'<>]*/gi

/** First supported chord-site URL in video description (or other text). */
export function findChordUrlInText(text: string): string | null {
  if (!text.trim()) return null
  const matches = text.match(CHORD_URL_RE)
  if (!matches?.length) return null
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;]+$/, '')
    try {
      const u = new URL(cleaned)
      if (u.protocol !== 'https:') continue
      const host = u.hostname.replace(/^www\./, '')
      if (
        host === 'chordsforchrist.com' ||
        host === 'worshiptogether.com' ||
        host === 'worshipalldays.com'
      ) {
        return u.href
      }
      if (/\/chords\//i.test(u.pathname)) {
        return u.href
      }
    } catch {
      continue
    }
  }
  return null
}