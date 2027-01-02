import { assertChordsForChristImportUrl } from './chordsForChristUrl.ts'
import {
  assertWorshipAllDaysUrl,
  isWorshipAllDaysHost,
} from './worshipAllDaysFromHtml.ts'
import {
  assertWorshipTogetherUrl,
  isWorshipTogetherHost,
} from './worshipTogetherFromHtml.ts'

const CHORD_SITE_HOSTS = new Set([
  'tamilchristiansongs.in',
  'tamilchristiansongs.org',
  'christsongs.in',
  'christsongs.org',
  'thegodsmusic.com',
  'worshipalldays.com',
  'worshiptogether.com',
])

export function assertAllowedChordImportUrl(urlString: string): URL {
  let url: URL
  try {
    url = new URL(urlString.trim())
  } catch {
    throw new Error('Invalid URL')
  }
  if (url.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are supported')
  }

  const host = url.hostname.replace(/^www\./, '')

  if (host === 'chordsforchrist.com') {
    return assertChordsForChristImportUrl(url)
  }

  if (isWorshipAllDaysHost(host)) {
    assertWorshipAllDaysUrl(url)
    return url
  }

  if (isWorshipTogetherHost(host)) {
    assertWorshipTogetherUrl(url)
    return url
  }

  if (!CHORD_SITE_HOSTS.has(host)) {
    throw new Error(
      'This host is not supported yet. Use chordsforchrist.com, tamilchristiansongs.in, thegodsmusic.com, worshipalldays.com, or worshiptogether.com.',
    )
  }
  if (!/\/chords\//i.test(url.pathname)) {
    throw new Error('URL must be a /chords/… page')
  }
  return url
}