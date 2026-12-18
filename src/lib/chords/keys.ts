/** Chromatic keys for transpose UI (Nashville + letter modes). */
export const CHROMATIC_KEYS = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

export type ChromaticKey = (typeof CHROMATIC_KEYS)[number]

/** Keys shown when picking or filtering a song’s original chart key. */
export const SONG_CATALOG_KEYS = [
  ...CHROMATIC_KEYS,
  'Am',
  'Bm',
  'Cm',
  'C#m',
  'Dm',
  'Em',
  'Ebm',
  'Fm',
  'F#m',
  'Gm',
  'G#m',
  'Abm',
  'Bbm',
] as const

/** Minor keys for transpose / setlist key dropdowns (paired with {@link CHROMATIC_KEYS}). */
export const MINOR_CATALOG_KEYS = [
  'Am',
  'Bm',
  'Cm',
  'C#m',
  'Dm',
  'Em',
  'Ebm',
  'Fm',
  'F#m',
  'Gm',
  'G#m',
  'Abm',
  'Bbm',
] as const

export function isSongCatalogKey(value: string): boolean {
  const normalized = normalizeCatalogKey(value)
  return (SONG_CATALOG_KEYS as readonly string[]).includes(normalized)
}

const ROOT_ALIASES: Record<string, ChromaticKey> = {
  Db: 'C#',
  'C#': 'C#',
  'D#': 'Eb',
  Eb: 'Eb',
  Gb: 'F#',
  'F#': 'F#',
  'G#': 'Ab',
  Ab: 'Ab',
  'A#': 'Bb',
  Bb: 'Bb',
  Cb: 'B',
  'B#': 'C',
  'E#': 'F',
  Fb: 'E',
  C: 'C',
  D: 'D',
  E: 'E',
  F: 'F',
  G: 'G',
  A: 'A',
  B: 'B',
}

export function isMinorKey(key: string): boolean {
  const k = key.trim()
  return /m$/i.test(k) && !/^([A-G][#b♯♭]?)?maj/i.test(k)
}

/** Strip minor suffix; keep sharp/flat on root (e.g. F#m → F#). */
export function keyRoot(key: string): string {
  const k = key.trim()
  if (isMinorKey(k)) {
    return k.slice(0, -1)
  }
  return k
}

/** Map D#, G#, etc. onto the chromatic list spelling. */
export function normalizeChromaticRoot(root: string): ChromaticKey | string {
  const r = root.trim()
  if ((CHROMATIC_KEYS as readonly string[]).includes(r)) {
    return r as ChromaticKey
  }
  return ROOT_ALIASES[r] ?? r
}

/** Normalize catalog / metadata keys (D#m → Ebm). */
export function catalogKeysEquivalent(a: string, b: string): boolean {
  return normalizeCatalogKey(a) === normalizeCatalogKey(b)
}

export function normalizeCatalogKey(key: string): string {
  const trimmed = key.trim()
  const minor = isMinorKey(trimmed)
  const root = normalizeChromaticRoot(keyRoot(trimmed))
  return minor ? `${root}m` : String(root)
}

/**
 * Target key written into `{key:}` after transpose.
 * Minor charts keep minor when picking a major root in the UI (E → Em).
 */
export function resolveTransposeToKey(fromKey: string, toKey: string): string {
  const to = toKey.trim()
  if (isMinorKey(fromKey) && !isMinorKey(to)) {
    const root = normalizeChromaticRoot(keyRoot(to))
    return `${root}m`
  }
  return normalizeCatalogKey(to)
}

/** Default value for the major-key transpose dropdown. */
export function transposeUiKey(chartKey: string): ChromaticKey {
  const root = normalizeChromaticRoot(keyRoot(chartKey))
  if ((CHROMATIC_KEYS as readonly string[]).includes(root)) {
    return root as ChromaticKey
  }
  return 'C'
}

export function isTransposeUiKey(value: string): value is ChromaticKey {
  return (CHROMATIC_KEYS as readonly string[]).includes(value)
}

/**
 * Target key after applying your saved preference to this chart (major/minor aware).
 */
export function displayTransposeKey(
  chartKey: string,
  userPreferredKey: string,
): string {
  return resolveTransposeToKey(chartKey, userPreferredKey)
}

/**
 * Transpose key for chord view / stage.
 * `?key=` wins; else `userPreferredKey` when provided; else chart key.
 */
export function viewKeyFromUrlParam(
  param: string | null,
  chartKey: string,
  userPreferredKey?: string | null,
): string {
  const p = param?.trim()
  if (p) {
    if (isSongCatalogKey(p)) return normalizeCatalogKey(p)
    if (isTransposeUiKey(p)) return displayTransposeKey(chartKey, p)
  }
  if (userPreferredKey?.trim()) {
    const u = userPreferredKey.trim()
    if (isSongCatalogKey(u)) return normalizeCatalogKey(u)
    return displayTransposeKey(chartKey, userPreferredKey)
  }
  return normalizeCatalogKey(chartKey || 'C')
}

export function semitonesBetween(fromKey: string, toKey: string): number {
  const from = normalizeChromaticRoot(keyRoot(fromKey))
  const to = normalizeChromaticRoot(keyRoot(toKey))
  const fromIdx = CHROMATIC_KEYS.indexOf(from as ChromaticKey)
  const toIdx = CHROMATIC_KEYS.indexOf(to as ChromaticKey)
  if (fromIdx < 0 || toIdx < 0) return 0
  return (toIdx - fromIdx + 12) % 12
}