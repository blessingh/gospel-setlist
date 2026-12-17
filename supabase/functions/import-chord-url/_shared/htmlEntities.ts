/** Decode common HTML entities in scraped chord-site markup. */
export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;?/gi, ' ')
    .replace(/&amp;nbsp;?/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCharCode(parseInt(h, 16)),
    )
    .replace(/\u00a0/g, ' ')
}

/** One-line label (section headings, titles). */
export function stripHtmlToText(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim()
}

/** Lyric fragment inside a chord paragraph — keep spaces for alignment. */
export function stripHtmlLyricFragment(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ''))
}