export const PAD_PRESET_IDS = ['pad', 'strings', 'bells', 'airy', 'drone'] as const

export type PadPresetId = (typeof PAD_PRESET_IDS)[number]

export type PadPreset = {
  id: PadPresetId
  label: string
  description: string
  neutralThird: boolean
  filterHz: number
  filterQ: number
  lfoHz: number
  lfoDepth: number
  chorusMix: number
  reverbScale: number
  layerGain: number
  brightnessBias: number
  /** Subtle looped air mixed into the layer (0–1 scale). */
  airLevel: number
  /** Echo send scaler for this texture. */
  echoScale: number
  /** Extra sub-octave body (0–1). */
  subBody: number
  /** High-shelf shine on the layer (dB). */
  topShelfDb: number
  voice: {
    primary: OscillatorType
    secondary: OscillatorType
    spreadCents: number
    subGain: number
    fifthGain: number
    thirdGain: number
    octaveGain: number
  }
}

export const PAD_PRESETS: Record<PadPresetId, PadPreset> = {
  pad: {
    id: 'pad',
    label: 'Warm pad',
    description: 'Velvety analog warmth — PadSphere-style service bed.',
    neutralThird: false,
    filterHz: 610,
    filterQ: 0.48,
    lfoHz: 0.038,
    lfoDepth: 68,
    chorusMix: 0.38,
    reverbScale: 1.26,
    layerGain: 0.85,
    brightnessBias: -0.1,
    airLevel: 0.44,
    echoScale: 0.82,
    subBody: 0.5,
    topShelfDb: 0.65,
    voice: {
      primary: 'sine',
      secondary: 'triangle',
      spreadCents: 17,
      subGain: 0.44,
      thirdGain: 0.21,
      fifthGain: 0.25,
      octaveGain: 0.13,
    },
  },
  strings: {
    id: 'strings',
    label: 'Strings',
    description: 'Slow bowed ensemble wash.',
    neutralThird: false,
    filterHz: 840,
    filterQ: 0.92,
    lfoHz: 0.085,
    lfoDepth: 72,
    chorusMix: 0.4,
    reverbScale: 1.28,
    layerGain: 0.76,
    brightnessBias: 0.04,
    airLevel: 0.42,
    echoScale: 0.75,
    subBody: 0.38,
    topShelfDb: 0.85,
    voice: {
      primary: 'sawtooth',
      secondary: 'triangle',
      spreadCents: 10,
      subGain: 0.3,
      thirdGain: 0.19,
      fifthGain: 0.24,
      octaveGain: 0.1,
    },
  },
  bells: {
    id: 'bells',
    label: 'Bells',
    description: 'Soft bell-like harmonics and shine.',
    neutralThird: false,
    filterHz: 1480,
    filterQ: 0.68,
    lfoHz: 0.035,
    lfoDepth: 48,
    chorusMix: 0.42,
    reverbScale: 1.34,
    layerGain: 0.7,
    brightnessBias: 0.26,
    airLevel: 0.28,
    echoScale: 1.05,
    subBody: 0.12,
    topShelfDb: 1.8,
    voice: {
      primary: 'sine',
      secondary: 'triangle',
      spreadCents: 13,
      subGain: 0.18,
      thirdGain: 0.17,
      fifthGain: 0.2,
      octaveGain: 0.24,
    },
  },
  airy: {
    id: 'airy',
    label: 'Airy pad',
    description: 'Wide, light texture for prayer and transitions.',
    neutralThird: false,
    filterHz: 1180,
    filterQ: 0.48,
    lfoHz: 0.09,
    lfoDepth: 165,
    chorusMix: 0.48,
    reverbScale: 1.38,
    layerGain: 0.74,
    brightnessBias: 0.22,
    airLevel: 0.72,
    echoScale: 1.1,
    subBody: 0.22,
    topShelfDb: 1.45,
    voice: {
      primary: 'triangle',
      secondary: 'sine',
      spreadCents: 18,
      subGain: 0.26,
      thirdGain: 0.18,
      fifthGain: 0.21,
      octaveGain: 0.2,
    },
  },
  drone: {
    id: 'drone',
    label: 'Open drone',
    description: 'Root and fifth only — any chord in the key.',
    neutralThird: true,
    filterHz: 580,
    filterQ: 0.42,
    lfoHz: 0.028,
    lfoDepth: 42,
    chorusMix: 0.2,
    reverbScale: 1.12,
    layerGain: 0.86,
    brightnessBias: -0.14,
    airLevel: 0.35,
    echoScale: 0.65,
    subBody: 0.55,
    topShelfDb: 0.35,
    voice: {
      primary: 'sine',
      secondary: 'sine',
      spreadCents: 8,
      subGain: 0.42,
      thirdGain: 0,
      fifthGain: 0.3,
      octaveGain: 0.15,
    },
  },
}

const LEGACY_PRESET_ID: Record<string, PadPresetId> = {
  warm: 'pad',
  soft: 'pad',
  taiao: 'pad',
  ahi: 'airy',
  wahi: 'drone',
  toiri: 'strings',
  shimmer: 'airy',
  cathedral: 'bells',
  strings: 'strings',
  drone: 'drone',
  bells: 'bells',
  airy: 'airy',
  pad: 'pad',
}

export function normalizePadPresetId(stored: string): PadPresetId {
  if (isPadPresetId(stored)) return stored
  return LEGACY_PRESET_ID[stored] ?? 'pad'
}

export function isPadPresetId(value: string): value is PadPresetId {
  return (PAD_PRESET_IDS as readonly string[]).includes(value)
}

export function getPadPreset(id: PadPresetId): PadPreset {
  return PAD_PRESETS[id]
}