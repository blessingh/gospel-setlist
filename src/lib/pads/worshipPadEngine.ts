import type { ChromaticKey } from '../chords/keys'
import {
  clampPadOctaveShift,
  padChordPartials,
  rootFrequencyHz,
  type PadPartialRole,
} from './padKeyPitch'
import {
  attachPadAirBed,
  createChorus,
  createPadEcho,
  createReverbImpulse,
  createSaturationCurve,
} from './padAudioUtils'
import { getPadPreset, type PadPreset, type PadPresetId } from './padPresets'

export type PadToneShape = {
  tone: number
  motion: number
  lowCut: number
  chorus: number
}

type PadLayer = {
  gain: GainNode
  highpass: BiquadFilterNode
  filter: BiquadFilterNode
  shaper: WaveShaperNode
  lfo: OscillatorNode
  lfoGain: GainNode
  oscillators: OscillatorNode[]
  chorusLfos: OscillatorNode[]
  airSrc: AudioBufferSourceNode | null
  octaveShift: number
  preset: PadPreset
}

const DEFAULT_SHAPE: PadToneShape = {
  tone: 0.46,
  motion: 0.38,
  lowCut: 0.1,
  chorus: 0.44,
}

function roleGain(preset: PadPreset, role: PadPartialRole): number {
  const v = preset.voice
  switch (role) {
    case 'root':
      return v.subGain
    case 'third':
      return v.thirdGain
    case 'fifth':
      return v.fifthGain
    case 'octave':
      return v.octaveGain
    default:
      return 0.15
  }
}

export class WorshipPadEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private dryBus: GainNode | null = null
  private wetBus: GainNode | null = null
  private bassShelf: BiquadFilterNode | null = null
  private echoSend: GainNode | null = null
  private fadeSeconds = 4
  private masterLevel = 0.74
  private reverbMix = 0.48
  private echoMix = 0.3
  private bassLevel = 0.52
  private layer: PadLayer | null = null
  private playing = false
  private activeKey: ChromaticKey | null = null
  private activeMinor = false
  private octaveShift = 0
  private presetId: PadPresetId = 'pad'
  private shape: PadToneShape = { ...DEFAULT_SHAPE }
  get isPlaying(): boolean {
    return this.playing
  }

  async ensureReady(): Promise<void> {
    if (!this.ctx) {
      const ctx = new AudioContext()
      const master = ctx.createGain()
      const glue = ctx.createDynamicsCompressor()
      glue.threshold.value = -26
      glue.knee.value = 22
      glue.ratio.value = 2.2
      glue.attack.value = 0.02
      glue.release.value = 0.35

      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -3.5
      limiter.knee.value = 0
      limiter.ratio.value = 18
      limiter.attack.value = 0.0015
      limiter.release.value = 0.07

      const dryBus = ctx.createGain()
      const wetBus = ctx.createGain()
      const convolver = ctx.createConvolver()
      convolver.buffer = createReverbImpulse(ctx, 5.2, 2.7)

      const bassShelf = ctx.createBiquadFilter()
      bassShelf.type = 'lowshelf'
      bassShelf.frequency.value = 118
      bassShelf.gain.value = 0

      const echo = createPadEcho(ctx)
      const echoSend = ctx.createGain()
      echoSend.gain.value = 0

      dryBus.connect(bassShelf)
      wetBus.connect(convolver)
      convolver.connect(bassShelf)
      dryBus.connect(echoSend)
      echoSend.connect(echo.input)
      echo.output.connect(bassShelf)

      bassShelf.connect(glue)
      glue.connect(limiter)
      limiter.connect(master)
      master.connect(ctx.destination)

      this.ctx = ctx
      this.master = master
      this.dryBus = dryBus
      this.wetBus = wetBus
      this.bassShelf = bassShelf
      this.echoSend = echoSend
      this.applyMixLevels()
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }
  }

  setMaster(level: number): void {
    this.masterLevel = Math.min(1, Math.max(0, level))
    this.applyMixLevels()
  }

  setReverb(level: number): void {
    this.reverbMix = Math.min(1, Math.max(0, level))
    this.applyMixLevels()
  }

  setEcho(level: number): void {
    this.echoMix = Math.min(1, Math.max(0, level))
    this.applyMixLevels()
  }

  setBass(level: number): void {
    this.bassLevel = Math.min(1, Math.max(0, level))
    this.applyMixLevels()
  }

  setFadeSeconds(seconds: number): void {
    this.fadeSeconds = Math.min(8, Math.max(0.5, seconds))
  }

  setPreset(id: PadPresetId): void {
    this.presetId = id
  }

  setOctaveShift(shift: number): void {
    this.octaveShift = clampPadOctaveShift(shift)
  }

  setToneShape(shape: Partial<PadToneShape>): void {
    this.shape = { ...this.shape, ...shape }
    if (this.layer) this.applyShapeToLayer(this.layer)
  }

  private applyMixLevels(): void {
    if (!this.master || !this.dryBus || !this.wetBus || !this.ctx) return
    const preset = getPadPreset(this.presetId)
    const now = this.ctx.currentTime
    const wet = this.reverbMix * 0.94 * preset.reverbScale
    const dry = 1 - wet * 0.26
    this.master.gain.setTargetAtTime(this.masterLevel, now, 0.03)
    this.dryBus.gain.setTargetAtTime(dry, now, 0.03)
    this.wetBus.gain.setTargetAtTime(wet, now, 0.03)
    if (this.echoSend) {
      const echoAmt = this.echoMix * preset.echoScale * 0.4
      this.echoSend.gain.setTargetAtTime(echoAmt, now, 0.03)
    }
    if (this.bassShelf) {
      const bassDb = -2 + this.bassLevel * 8
      this.bassShelf.gain.setTargetAtTime(bassDb, now, 0.03)
    }
  }

  private brightnessHz(preset: PadPreset): number {
    const toneScale = 0.55 + this.shape.tone * 1.1
    return preset.filterHz * toneScale + preset.brightnessBias * 420
  }

  private applyShapeToLayer(layer: PadLayer): void {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime
    const preset = layer.preset
    layer.filter.frequency.setTargetAtTime(this.brightnessHz(preset), now, 0.06)
    layer.highpass.frequency.setTargetAtTime(
      28 + this.shape.lowCut * 320,
      now,
      0.06,
    )
    layer.lfoGain.gain.setTargetAtTime(
      preset.lfoDepth * (0.15 + this.shape.motion * 0.95),
      now,
      0.06,
    )
  }

  private spawnLayer(key: ChromaticKey, minorChord: boolean): PadLayer {
    const ctx = this.ctx!
    const preset = getPadPreset(this.presetId)
    const rootHz = rootFrequencyHz(key, this.octaveShift)
    const partials = padChordPartials(minorChord, preset.neutralThird)

    const gain = ctx.createGain()
    gain.gain.value = 0

    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 28 + this.shape.lowCut * 320
    highpass.Q.value = 0.7

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = this.brightnessHz(preset)
    filter.Q.value = preset.filterQ

    const warmth = ctx.createBiquadFilter()
    warmth.type = 'lowshelf'
    warmth.frequency.value = 165
    warmth.gain.value = 2.4 + preset.subBody * 1.2

    const shine = ctx.createBiquadFilter()
    shine.type = 'highshelf'
    shine.frequency.value = 3400
    shine.gain.value = preset.topShelfDb

    const shaper = ctx.createWaveShaper()
    shaper.curve = createSaturationCurve(0.11) as Float32Array<ArrayBuffer>
    shaper.oversample = '4x'

    const smooth = ctx.createBiquadFilter()
    smooth.type = 'lowpass'
    smooth.frequency.value = 9200
    smooth.Q.value = 0.35

    const chorus = createChorus(
      ctx,
      Math.min(1, preset.chorusMix * (0.5 + this.shape.chorus * 0.9)),
    )

    const lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = preset.lfoHz
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = preset.lfoDepth * (0.15 + this.shape.motion * 0.95)
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    gain.connect(highpass)
    highpass.connect(filter)
    filter.connect(warmth)
    warmth.connect(shine)
    shine.connect(shaper)
    shaper.connect(smooth)
    smooth.connect(chorus.input)
    chorus.output.connect(this.dryBus!)
    chorus.output.connect(this.wetBus!)

    const airSrc = attachPadAirBed(ctx, gain, preset.airLevel * 0.022)

    const oscillators: OscillatorNode[] = []

    if (preset.subBody > 0.05) {
      const sub = ctx.createOscillator()
      sub.type = 'sine'
      sub.frequency.value = rootHz / 2
      const subG = ctx.createGain()
      subG.gain.value = preset.subBody * 0.13
      sub.connect(subG)
      subG.connect(gain)
      sub.start()
      oscillators.push(sub)
    }
    const spread = preset.voice.spreadCents

    for (const partial of partials) {
      const freq = rootHz * partial.ratio
      const baseGain = roleGain(preset, partial.role)
      if (baseGain <= 0.001) continue

      const osc = ctx.createOscillator()
      osc.type = preset.voice.primary
      osc.frequency.value = freq
      const oscGain = ctx.createGain()
      oscGain.gain.value = baseGain
      osc.connect(oscGain)
      oscGain.connect(gain)
      osc.start()
      oscillators.push(osc)

      const det = ctx.createOscillator()
      det.type = preset.voice.secondary
      det.frequency.value = freq
      det.detune.value = spread
      const dGain = ctx.createGain()
      dGain.gain.value = baseGain * 0.44
      det.connect(dGain)
      dGain.connect(gain)
      det.start()
      oscillators.push(det)

      const det2 = ctx.createOscillator()
      det2.type = preset.voice.secondary
      det2.frequency.value = freq
      det2.detune.value = -spread * 0.85
      const d2Gain = ctx.createGain()
      d2Gain.gain.value = baseGain * 0.38
      det2.connect(d2Gain)
      d2Gain.connect(gain)
      det2.start()
      oscillators.push(det2)
    }

    if (preset.id === 'pad') {
      const warm = ctx.createOscillator()
      warm.type = 'sawtooth'
      warm.frequency.value = rootHz
      warm.detune.value = -spread * 0.35
      const warmG = ctx.createGain()
      warmG.gain.value = 0.055
      const warmLp = ctx.createBiquadFilter()
      warmLp.type = 'lowpass'
      warmLp.frequency.value = 520
      warmLp.Q.value = 0.4
      warm.connect(warmG)
      warmG.connect(warmLp)
      warmLp.connect(gain)
      warm.start()
      oscillators.push(warm)
    }

    const shimmerMults =
      preset.id === 'strings'
        ? [2, 3, 4, 5]
        : preset.id === 'bells'
          ? []
          : preset.id === 'drone'
            ? [2]
            : [2, 3, 4]

    for (const mult of shimmerMults) {
      const osc = ctx.createOscillator()
      osc.type = preset.id === 'strings' ? 'sine' : 'triangle'
      osc.frequency.value = rootHz * mult
      const g = ctx.createGain()
      const base = preset.id === 'strings' ? 0.042 : 0.028
      g.gain.value = base / Math.sqrt(mult)
      osc.connect(g)
      g.connect(gain)
      osc.start()
      oscillators.push(osc)
    }

    if (preset.id === 'bells') {
      const bellRatios = [2.4, 3.1, 4.2, 5.6, 6.8]
      for (const ratio of bellRatios) {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = rootHz * ratio
        const g = ctx.createGain()
        g.gain.value = 0.055 / Math.sqrt(ratio)
        osc.connect(g)
        g.connect(gain)
        osc.start()
        oscillators.push(osc)
      }
    }

    return {
      gain,
      highpass,
      filter,
      shaper,
      lfo,
      lfoGain,
      oscillators,
      chorusLfos: chorus.lfos,
      airSrc,
      octaveShift: this.octaveShift,
      preset,
    }
  }

  private fadeIn(layer: PadLayer): void {
    const ctx = this.ctx!
    const now = ctx.currentTime
    const target = getPadPreset(this.presetId).layerGain
    const dur = this.fadeSeconds
    layer.gain.gain.cancelScheduledValues(now)
    layer.gain.gain.setValueAtTime(0.0001, now)
    layer.gain.gain.exponentialRampToValueAtTime(
      Math.max(target, 0.001),
      now + dur,
    )
  }

  private fadeOutAndDispose(layer: PadLayer): void {
    const ctx = this.ctx!
    const now = ctx.currentTime
    layer.gain.gain.cancelScheduledValues(now)
    const current = Math.max(layer.gain.gain.value, 0.0001)
    layer.gain.gain.setValueAtTime(current, now)
    layer.gain.gain.exponentialRampToValueAtTime(0.0001, now + this.fadeSeconds)
    const ms = this.fadeSeconds * 1000 + 100
    window.setTimeout(() => {
      for (const osc of layer.oscillators) {
        try {
          osc.stop()
        } catch {
          /* */
        }
      }
      try {
        layer.lfo.stop()
      } catch {
        /* */
      }
      for (const lfo of layer.chorusLfos) {
        try {
          lfo.stop()
        } catch {
          /* */
        }
      }
      if (layer.airSrc) {
        try {
          layer.airSrc.stop()
        } catch {
          /* */
        }
      }
      layer.gain.disconnect()
      layer.highpass.disconnect()
      layer.filter.disconnect()
      layer.shaper.disconnect()
    }, ms)
  }

  private async respawnIfPlaying(): Promise<void> {
    if (!this.playing || !this.activeKey) return
    await this.play(this.activeKey, this.activeMinor, true)
  }

  async play(
    key: ChromaticKey,
    minorChord: boolean,
    forceCrossfade = false,
  ): Promise<void> {
    await this.ensureReady()
    if (
      !forceCrossfade &&
      this.playing &&
      this.layer &&
      this.activeKey === key &&
      this.activeMinor === minorChord &&
      this.layer.preset.id === this.presetId &&
      this.octaveShift === this.layer.octaveShift
    ) {
      return
    }

    this.applyMixLevels()

    if (this.playing && this.layer) {
      const prev = this.layer
      this.layer = this.spawnLayer(key, minorChord)
      this.fadeIn(this.layer)
      this.fadeOutAndDispose(prev)
    } else {
      this.layer = this.spawnLayer(key, minorChord)
      this.fadeIn(this.layer)
      this.playing = true
    }

    this.activeKey = key
    this.activeMinor = minorChord
  }

  async setKey(key: ChromaticKey, minorChord: boolean): Promise<void> {
    if (!this.playing) {
      this.activeKey = key
      this.activeMinor = minorChord
      return
    }
    await this.play(key, minorChord)
  }

  async setPresetLive(id: PadPresetId): Promise<void> {
    this.presetId = id
    this.applyMixLevels()
    await this.respawnIfPlaying()
  }

  async stop(): Promise<void> {
    if (!this.playing || !this.layer) {
      this.playing = false
      this.activeKey = null
      return
    }
    const prev = this.layer
    this.layer = null
    this.playing = false
    this.activeKey = null
    this.fadeOutAndDispose(prev)
  }

  dispose(): void {
    void this.stop()
    if (this.ctx) {
      void this.ctx.close()
    }
    this.ctx = null
    this.master = null
    this.dryBus = null
    this.wetBus = null
    this.bassShelf = null
    this.echoSend = null
  }
}

let shared: WorshipPadEngine | null = null

export function getWorshipPadEngine(): WorshipPadEngine {
  if (!shared) shared = new WorshipPadEngine()
  return shared
}

export function disposeWorshipPadEngine(): void {
  shared?.dispose()
  shared = null
}