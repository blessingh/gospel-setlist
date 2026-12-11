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
  'Dm',
  'Em',
  'Fm',
  'F#m',
  'Gm',
  'Abm',
] as const

/** Major/minor roots for transpose (letter charts use major key label, e.g. D). */
function keyRoot(key: string): string {
  return key.replace(/m$/i, '')
}

export function semitonesBetween(fromKey: string, toKey: string): number {
  const from = CHROMATIC_KEYS.indexOf(keyRoot(fromKey) as ChromaticKey)
  const to = CHROMATIC_KEYS.indexOf(keyRoot(toKey) as ChromaticKey)
  if (from < 0 || to < 0) return 0
  return (to - from + 12) % 12
}