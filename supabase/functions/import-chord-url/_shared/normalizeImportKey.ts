/** Normalize scale labels from chord sites (JSON-LD, data attributes, headings). */
export function normalizeImportKeyLabel(
  raw: string | undefined | null,
): string | null {
  const trimmed = raw?.trim()
  if (!trimmed) return null

  const minorWord = trimmed.match(
    /^([A-G][#b♯♭]?)\s*[-\s]?(minor|min)\.?$/i,
  )
  if (minorWord) return `${normalizeRoot(minorWord[1]!)}m`

  const majorWord = trimmed.match(
    /^([A-G][#b♯♭]?)\s*[-\s]?(major|maj)\.?$/i,
  )
  if (majorWord) return normalizeRoot(majorWord[1]!)

  if (/^[A-G][#b♯♭]?m$/i.test(trimmed)) {
    return `${normalizeRoot(trimmed.slice(0, -1))}m`
  }

  if (/^[A-G][#b♯♭]?$/i.test(trimmed)) {
    return normalizeRoot(trimmed)
  }

  return null
}

function normalizeRoot(root: string): string {
  const r = root.trim()
  const map: Record<string, string> = {
    Db: 'C#',
    'D#': 'Eb',
    Gb: 'F#',
    'G#': 'Ab',
    'A#': 'Bb',
    Cb: 'B',
    'B#': 'C',
    'E#': 'F',
    Fb: 'E',
  }
  return map[r] ?? r
}

export function parseKeyFromHtmlMeta(html: string): string | undefined {
  for (const m of html.matchAll(
    /data-(?:original-scale|song-key)="([^"]+)"/gi,
  )) {
    const key = normalizeImportKeyLabel(m[1])
    if (key) return key
  }

  const keyLabel = html.match(
    /\bKey:\s*([A-G][#b]?\s*(?:Minor|Major|min|maj)?m?)\b/i,
  )?.[1]
  const fromLabel = normalizeImportKeyLabel(keyLabel)
  if (fromLabel) return fromLabel

  return undefined
}