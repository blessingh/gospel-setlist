import { parseGodsMusicChordPage } from './godsMusicFromHtml.ts'
import { parseTamilChristianSongsChordPage } from './tamilChristianSongsFromHtml.ts'

export function parseChordImportPage(
  html: string,
  sourceUrl: string,
  host: string,
) {
  if (host === 'thegodsmusic.com') {
    return parseGodsMusicChordPage(html, sourceUrl)
  }
  return parseTamilChristianSongsChordPage(html, sourceUrl)
}