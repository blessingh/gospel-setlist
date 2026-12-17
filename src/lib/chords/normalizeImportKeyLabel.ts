import { normalizeCatalogKey } from './keys'

/** Normalize scale labels from imports (sites, OCR, metadata). */
export function normalizeImportKeyLabel(
  raw: string | undefined | null,
): string | null {
  const trimmed = raw?.trim()
  if (!trimmed) return null

  const minorWord = trimmed.match(
    /^([A-G][#b♯♭]?)\s*[-\s]?(minor|min)\.?$/i,
  )
  if (minorWord) {
    return normalizeCatalogKey(`${minorWord[1]}m`)
  }

  const majorWord = trimmed.match(
    /^([A-G][#b♯♭]?)\s*[-\s]?(major|maj)\.?$/i,
  )
  if (majorWord) {
    return normalizeCatalogKey(majorWord[1]!)
  }

  if (/^[A-G][#b♯♭]?m?$/i.test(trimmed)) {
    return normalizeCatalogKey(trimmed)
  }

  return null
}