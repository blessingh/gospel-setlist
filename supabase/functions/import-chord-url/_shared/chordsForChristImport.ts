import { importFromChordsForChristApi } from './chordsForChristApi.ts'
import { finalizeImportChart } from './finalizeImportChart.ts'
import { parseChordsForChristSongPage } from './chordsForChristFromHtml.ts'
import { titleFromChordsForChristUrl } from './chordsForChristUrl.ts'

const FETCH_UA =
  'GospelSetlistChordImport/1.0 (+https://github.com/gospel-setlist)'

export async function fetchChordsForChristImport(sourceUrl: URL) {
  const title = titleFromChordsForChristUrl(sourceUrl)

  try {
    const fromApi = await importFromChordsForChristApi(title)
    if (fromApi) {
      return {
        ...fromApi,
        sourceUrl: sourceUrl.href,
        rawChart: finalizeImportChart(fromApi.rawChart),
      }
    }
  } catch {
    /* fall back to song.php SEO page */
  }

  const pageUrl =
    `https://chordsforchrist.com/song.php?title=${encodeURIComponent(title)}`

  const res = await fetch(pageUrl, {
    headers: {
      'User-Agent': FETCH_UA,
      Accept: 'text/html',
    },
    redirect: 'follow',
  })

  if (!res.ok) {
    throw new Error(`Could not load ChordsforChrist page (${res.status})`)
  }

  const html = await res.text()
  const parsed = parseChordsForChristSongPage(html, sourceUrl.href)
  return {
    ...parsed,
    rawChart: finalizeImportChart(parsed.rawChart),
  }
}