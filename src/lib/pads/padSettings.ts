import { storageKey } from '../branding'
import type { ChromaticKey } from '../chords/keys'
import { clampPadOctaveShift, isChromaticKey } from './padKeyPitch'
import { normalizePadPresetId, type PadPresetId } from './padPresets'

const STORAGE = storageKey('pads-settings')

export type PadSettings = {
  key: ChromaticKey
  octaveShift: number
  minorChord: boolean
  presetId: PadPresetId
  master: number
  reverb: number
  echo: number
  bass: number
  fadeSeconds: number
  tone: number
  motion: number
  lowCut: number
  chorus: number
}

const DEFAULTS: PadSettings = {
  key: 'C',
  octaveShift: 0,
  minorChord: false,
  presetId: 'pad',
  master: 0.74,
  reverb: 0.48,
  echo: 0.3,
  bass: 0.52,
  fadeSeconds: 4,
  tone: 0.46,
  motion: 0.38,
  lowCut: 0.1,
  chorus: 0.44,
}

export function loadPadSettings(): PadSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULTS }
  try {
    const raw = localStorage.getItem(STORAGE)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<PadSettings> & Record<string, unknown>
    const storedKey = parsed.key ?? ''
    const storedPreset = parsed.presetId ?? DEFAULTS.presetId
    return {
      key: isChromaticKey(storedKey) ? storedKey : DEFAULTS.key,
      octaveShift: clampPadOctaveShift(
        typeof parsed.octaveShift === 'number' ? parsed.octaveShift : DEFAULTS.octaveShift,
      ),
      minorChord: Boolean(parsed.minorChord),
      presetId: normalizePadPresetId(String(storedPreset)),
      master: clamp01(parsed.master ?? DEFAULTS.master),
      reverb: clamp01(parsed.reverb ?? DEFAULTS.reverb),
      echo: clamp01(parsed.echo ?? DEFAULTS.echo),
      bass: clamp01(parsed.bass ?? DEFAULTS.bass),
      fadeSeconds: clampFade(parsed.fadeSeconds ?? DEFAULTS.fadeSeconds),
      tone: clamp01(parsed.tone ?? DEFAULTS.tone),
      motion: clamp01(parsed.motion ?? DEFAULTS.motion),
      lowCut: clamp01(parsed.lowCut ?? DEFAULTS.lowCut),
      chorus: clamp01(parsed.chorus ?? DEFAULTS.chorus),
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export function savePadSettings(settings: PadSettings): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE, JSON.stringify(settings))
  } catch {
    /* quota */
  }
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0.5
  return Math.min(1, Math.max(0, n))
}

function clampFade(n: number): number {
  if (!Number.isFinite(n)) return DEFAULTS.fadeSeconds
  return Math.min(8, Math.max(0.5, n))
}