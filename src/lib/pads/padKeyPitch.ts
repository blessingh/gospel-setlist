import {
  CHROMATIC_KEYS,
  type ChromaticKey,
  keyRoot,
  normalizeChromaticRoot,
} from '../chords/keys'

const ROOT_MIDI = 48 // C3 — warm register for pads

const SEMITONE_FROM_C: Record<ChromaticKey, number> = {
  C: 0,
  'C#': 1,
  D: 2,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  G: 7,
  Ab: 8,
  A: 9,
  Bb: 10,
  B: 11,
}

export function padDisplayLabel(rootKey: ChromaticKey, minorChord: boolean): string {
  return minorChord ? `${rootKey}m` : rootKey
}

export const PAD_OCTAVE_SHIFT_MIN = -2
export const PAD_OCTAVE_SHIFT_MAX = 2

export function clampPadOctaveShift(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(
    PAD_OCTAVE_SHIFT_MAX,
    Math.max(PAD_OCTAVE_SHIFT_MIN, Math.round(value)),
  )
}

export function rootFrequencyHz(key: string, octaveShift = 0): number {
  const root = normalizeChromaticRoot(keyRoot(key)) as ChromaticKey
  const semi = SEMITONE_FROM_C[root] ?? 0
  const shift = clampPadOctaveShift(octaveShift)
  const midi = ROOT_MIDI + semi + shift * 12
  return 440 * 2 ** ((midi - 69) / 12)
}

export function formatPadOctaveShift(octaveShift: number): string {
  const s = clampPadOctaveShift(octaveShift)
  if (s === 0) return '0'
  return s > 0 ? `+${s}` : String(s)
}

export type PadPartialRole = 'root' | 'third' | 'fifth' | 'octave'

export function padChordPartials(
  minorChord: boolean,
  neutralThird: boolean,
): Array<{ ratio: number; role: PadPartialRole }> {
  const P5 = 2 ** (7 / 12)
  const partials: Array<{ ratio: number; role: PadPartialRole }> = [
    { ratio: 1, role: 'root' },
    { ratio: P5, role: 'fifth' },
    { ratio: 2, role: 'octave' },
  ]
  if (!neutralThird) {
    const third = minorChord ? 2 ** (3 / 12) : 2 ** (4 / 12)
    partials.splice(1, 0, { ratio: third, role: 'third' })
  }
  return partials
}

export function isChromaticKey(value: string): value is ChromaticKey {
  return (CHROMATIC_KEYS as readonly string[]).includes(value)
}