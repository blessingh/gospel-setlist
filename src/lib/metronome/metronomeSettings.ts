import { storageKey } from '../branding'
import {
  BPM_MAX,
  BPM_MIN,
  isClickMeterId,
  isClickSoundId,
  isClickSubdivisionId,
  type ClickMeterId,
  type ClickSoundId,
  type ClickSubdivisionId,
} from './metronomeMeter'

const STORAGE = storageKey('metronome-settings')
const LEGACY_PAD_STORAGE = storageKey('pads-settings')

export type MetronomeSettings = {
  bpm: number
  volume: number
  meter: ClickMeterId
  subdivision: ClickSubdivisionId
  sound: ClickSoundId
}

const DEFAULTS: MetronomeSettings = {
  bpm: 120,
  volume: 0.5,
  meter: '4/4',
  subdivision: 'beat',
  sound: 'beep',
}

export function loadMetronomeSettings(): MetronomeSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULTS }
  try {
    const raw = localStorage.getItem(STORAGE)
    if (raw) {
      return parseSettings(JSON.parse(raw) as Partial<MetronomeSettings>)
    }
    const legacyRaw = localStorage.getItem(LEGACY_PAD_STORAGE)
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<string, unknown>
      return parseSettings(legacyFromPadsSettings(legacy))
    }
    return { ...DEFAULTS }
  } catch {
    return { ...DEFAULTS }
  }
}

function legacyFromPadsSettings(legacy: Record<string, unknown>): Partial<MetronomeSettings> {
  const out: Partial<MetronomeSettings> = {}
  if (typeof legacy.clickBpm === 'number') out.bpm = legacy.clickBpm
  if (typeof legacy.clickVolume === 'number') out.volume = legacy.clickVolume
  if (typeof legacy.clickMeter === 'string' && isClickMeterId(legacy.clickMeter)) {
    out.meter = legacy.clickMeter
  }
  if (typeof legacy.clickSubdivision === 'string' && isClickSubdivisionId(legacy.clickSubdivision)) {
    out.subdivision = legacy.clickSubdivision
  }
  if (typeof legacy.clickSound === 'string' && isClickSoundId(legacy.clickSound)) {
    out.sound = legacy.clickSound
  }
  return out
}

function parseSettings(parsed: Partial<MetronomeSettings>): MetronomeSettings {
  const meter = parsed.meter ?? DEFAULTS.meter
  const subdiv = parsed.subdivision ?? DEFAULTS.subdivision
  const sound = parsed.sound ?? DEFAULTS.sound
  return {
    bpm: clampBpm(parsed.bpm ?? DEFAULTS.bpm),
    volume: clamp01(parsed.volume ?? DEFAULTS.volume),
    meter: isClickMeterId(meter) ? meter : DEFAULTS.meter,
    subdivision: isClickSubdivisionId(subdiv) ? subdiv : DEFAULTS.subdivision,
    sound: isClickSoundId(sound) ? sound : DEFAULTS.sound,
  }
}

export function saveMetronomeSettings(settings: MetronomeSettings): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE, JSON.stringify(settings))
  } catch {
    /* */
  }
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return DEFAULTS.volume
  return Math.min(1, Math.max(0, n))
}

function clampBpm(n: number): number {
  if (!Number.isFinite(n)) return DEFAULTS.bpm
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(n)))
}