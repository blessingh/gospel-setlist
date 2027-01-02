export function isChordsForChristHost(host: string): boolean {
  return host.replace(/^www\./, '') === 'chordsforchrist.com'
}

/** Title slug from `#song/…` or `song.php?title=…`. */
export function titleFromChordsForChristUrl(url: URL): string {
  const hash = url.hash || ''
  if (hash.startsWith('#song/')) {
    const raw = hash.slice('#song/'.length).split(/[?#]/)[0] ?? ''
    const title = decodeURIComponent(raw).trim()
    if (title) return title
  }

  const fromQuery = url.searchParams.get('title')?.trim()
  if (fromQuery && /song\.php$/i.test(url.pathname)) {
    return fromQuery
  }

  throw new Error(
    'Paste a ChordsforChrist song link (#song/… or song.php?title=…).',
  )
}

export function assertChordsForChristImportUrl(url: URL): URL {
  if (!isChordsForChristHost(url.hostname)) {
    throw new Error('Not a chordsforchrist.com URL')
  }
  if (url.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are supported')
  }
  titleFromChordsForChristUrl(url)
  return url
}