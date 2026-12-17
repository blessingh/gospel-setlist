import { parseGodsMusicChordPage } from './godsMusicFromHtml.ts'
import { parseTamilChristianSongsChordPage } from './tamilChristianSongsFromHtml.ts'
import {
  isWorshipAllDaysHost,
  parseWorshipAllDaysChordPage,
} from './worshipAllDaysFromHtml.ts'

export function parseChordImportPage(
  html: string,
  sourceUrl: string,
  host: string,
) {
  if (host === 'thegodsmusic.com') {
    return parseGodsMusicChordPage(html, sourceUrl)
  }
  if (isWorshipAllDaysHost(host)) {
    return parseWorshipAllDaysChordPage(html, sourceUrl)
  }
  return parseTamilChristianSongsChordPage(html, sourceUrl)
}