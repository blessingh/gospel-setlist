export const CLICK_METERS = [
  '2/4',
  '3/4',
  '4/4',
  '5/4',
  '6/8',
  '7/8',
  '9/8',
  '12/8',
] as const

export type ClickMeterId = (typeof CLICK_METERS)[number]

export const CLICK_SUBDIVISIONS = ['beat', 'eighth', 'triplet'] as const
export type ClickSubdivisionId = (typeof CLICK_SUBDIVISIONS)[number]

export const CLICK_SOUNDS = ['beep', 'wood', 'shaker', 'rim'] as const
export type ClickSoundId = (typeof CLICK_SOUNDS)[number]

export type ClickMeterConfig = {
  beatsPerBar: number
  accentedBeats: number[]
  label: string
  hint?: string
}

export const CLICK_METER_CONFIG: Record<ClickMeterId, ClickMeterConfig> = {
  '2/4': { beatsPerBar: 2, accentedBeats: [0], label: '2/4', hint: 'March' },
  '3/4': { beatsPerBar: 3, accentedBeats: [0], label: '3/4', hint: 'Waltz' },
  '4/4': { beatsPerBar: 4, accentedBeats: [0], label: '4/4', hint: 'Common time' },
  '5/4': { beatsPerBar: 5, accentedBeats: [0, 3], label: '5/4', hint: '3+2' },
  '6/8': { beatsPerBar: 6, accentedBeats: [0, 3], label: '6/8', hint: 'Jig' },
  '7/8': { beatsPerBar: 7, accentedBeats: [0], label: '7/8', hint: 'Balkan' },
  '9/8': { beatsPerBar: 3, accentedBeats: [0], label: '9/8', hint: 'Compound' },
  '12/8': { beatsPerBar: 4, accentedBeats: [0], label: '12/8', hint: 'Shuffle' },
}

export const TEMPO_MARKINGS = [
  { label: 'Largo', bpm: 40 },
  { label: 'Andante', bpm: 80 },
  { label: 'Allegro', bpm: 120 },
  { label: 'Presto', bpm: 180 },
  { label: 'Prestissimo', bpm: 208 },
] as const

export const BPM_MIN = 20
export const BPM_MAX = 300

export function subdivisionFactor(subdivision: ClickSubdivisionId): number {
  switch (subdivision) {
    case 'eighth':
      return 2
    case 'triplet':
      return 3
    default:
      return 1
  }
}

export function clicksPerBar(
  meter: ClickMeterId,
  subdivision: ClickSubdivisionId,
): number {
  const cfg = CLICK_METER_CONFIG[meter]
  return cfg.beatsPerBar * subdivisionFactor(subdivision)
}

export function clickIntervalSeconds(
  bpm: number,
  subdivision: ClickSubdivisionId,
): number {
  const subdiv = subdivisionFactor(subdivision)
  return 60 / bpm / subdiv
}

export function beatIndexInBar(
  clickIndex: number,
  meter: ClickMeterId,
  subdivision: ClickSubdivisionId,
): number {
  const perBar = clicksPerBar(meter, subdivision)
  return ((clickIndex % perBar) + perBar) % perBar
}

export function isAccentClick(
  clickIndex: number,
  meter: ClickMeterId,
  subdivision: ClickSubdivisionId,
): boolean {
  const cfg = CLICK_METER_CONFIG[meter]
  const subdiv = subdivisionFactor(subdivision)
  const inBar = beatIndexInBar(clickIndex, meter, subdivision)
  const beatIndex = Math.floor(inBar / subdiv)
  return cfg.accentedBeats.includes(beatIndex)
}

export function isClickMeterId(value: string): value is ClickMeterId {
  return (CLICK_METERS as readonly string[]).includes(value)
}

export function isClickSubdivisionId(value: string): value is ClickSubdivisionId {
  return (CLICK_SUBDIVISIONS as readonly string[]).includes(value)
}

export function isClickSoundId(value: string): value is ClickSoundId {
  return (CLICK_SOUNDS as readonly string[]).includes(value)
}