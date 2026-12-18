import { isMinorKey, isSongCatalogKey, normalizeCatalogKey } from './keys'

export const DEFAULT_FAVORITE_TRANSPOSE_KEYS: readonly string[] = [
  'D',
  'G',
  'Em',
  'Am',
]

export const MAX_FAVORITE_TRANSPOSE_KEYS = 8

/** Stage header shows at most this many tonality-matched favorites beside the title. */
export const STAGE_QUICK_TRANSPOSE_KEY_LIMIT = 2

/** Normalize, dedupe, and cap user favorite transpose keys for stage shortcuts. */
export function parseFavoriteTransposeKeys(
  raw: unknown,
  fallback?: readonly string[],
): string[] {
  if (raw == null) {
    return fallback ? [...fallback] : []
  }
  if (!Array.isArray(raw)) {
    return fallback ? [...fallback] : []
  }
  const out: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed || !isSongCatalogKey(trimmed)) continue
    const normalized = normalizeCatalogKey(trimmed)
    if (out.includes(normalized)) continue
    out.push(normalized)
    if (out.length >= MAX_FAVORITE_TRANSPOSE_KEYS) break
  }
  if (out.length > 0) return out
  return fallback ? [...fallback] : []
}

export function keysTransposeMatch(a: string, b: string): boolean {
  return normalizeCatalogKey(a) === normalizeCatalogKey(b)
}

/** Stage shortcuts: major song → major favorites only; minor song → minor only. */
export function filterFavoriteKeysForSongTonality(
  favorites: string[],
  songKey: string,
): string[] {
  const parsed = parseFavoriteTransposeKeys(favorites, [])
  if (!parsed.length) return []
  const songMinor = isMinorKey(normalizeCatalogKey(songKey || 'C'))
  return parsed.filter((k) =>
    songMinor ? isMinorKey(k) : !isMinorKey(k),
  )
}