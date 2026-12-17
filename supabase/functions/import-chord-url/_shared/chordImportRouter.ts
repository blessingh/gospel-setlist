import { finalizeImportChart } from './finalizeImportChart.ts'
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
  const parsed =
    host === 'thegodsmusic.com'
      ? parseGodsMusicChordPage(html, sourceUrl)
      : isWorshipAllDaysHost(host)
        ? parseWorshipAllDaysChordPage(html, sourceUrl)
        : parseTamilChristianSongsChordPage(html, sourceUrl)

  return {
    ...parsed,
    rawChart: finalizeImportChart(parsed.rawChart),
  }
}