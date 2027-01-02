import {
  BPM_MAX,
  BPM_MIN,
  beatIndexInBar,
  clickIntervalSeconds,
  isAccentClick,
  type ClickMeterId,
  type ClickSoundId,
  type ClickSubdivisionId,
} from './metronomeMeter'

export type MetronomeBeatListener = (
  beatInBar: number,
  accent: boolean,
  clickIndex: number,
) => void

export class MetronomeClickTrack {
  private ctx: AudioContext | null = null
  private out: GainNode | null = null
  private enabled = false
  private volume = 0.5
  private bpm = 120
  private meter: ClickMeterId = '4/4'
  private subdivision: ClickSubdivisionId = 'beat'
  private sound: ClickSoundId = 'beep'
  private clickIndex = 0
  private nextClickAt = 0
  private timer: ReturnType<typeof setInterval> | null = null
  private onBeat: MetronomeBeatListener | null = null

  get running(): boolean {
    return this.enabled
  }

  attach(ctx: AudioContext, destination: AudioNode): void {
    this.ctx = ctx
    this.out = ctx.createGain()
    this.out.gain.value = this.volume
    this.out.connect(destination)
  }

  setOnBeat(listener: MetronomeBeatListener | null): void {
    this.onBeat = listener
  }

  setEnabled(on: boolean): void {
    this.enabled = on
    if (!this.ctx || !this.out) return
    if (on) {
      this.clickIndex = 0
      this.nextClickAt = this.ctx.currentTime + 0.05
      this.startScheduler()
    } else {
      this.stopScheduler()
    }
  }

  setVolume(level: number): void {
    this.volume = Math.min(1, Math.max(0, level))
    if (this.out) {
      this.out.gain.setTargetAtTime(this.volume, this.ctx?.currentTime ?? 0, 0.04)
    }
  }

  setBpm(bpm: number): void {
    this.bpm = Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)))
  }

  setMeter(meter: ClickMeterId): void {
    this.meter = meter
    this.clickIndex = 0
    if (this.enabled && this.ctx) {
      this.nextClickAt = this.ctx.currentTime + 0.05
    }
  }

  setSubdivision(subdivision: ClickSubdivisionId): void {
    this.subdivision = subdivision
    this.clickIndex = 0
    if (this.enabled && this.ctx) {
      this.nextClickAt = this.ctx.currentTime + 0.05
    }
  }

  setSound(sound: ClickSoundId): void {
    this.sound = sound
  }

  private startScheduler(): void {
    this.stopScheduler()
    this.timer = setInterval(() => this.tick(), 25)
  }

  private stopScheduler(): void {
    if (this.timer !== null) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  private tick(): void {
    const ctx = this.ctx
    const out = this.out
    if (!ctx || !out || !this.enabled) return
    const horizon = ctx.currentTime + 0.12
    const step = clickIntervalSeconds(this.bpm, this.subdivision)
    while (this.nextClickAt < horizon) {
      const accent = isAccentClick(this.clickIndex, this.meter, this.subdivision)
      const beatInBar = beatIndexInBar(this.clickIndex, this.meter, this.subdivision)
      const idx = this.clickIndex
      this.playClick(this.nextClickAt, accent)
      this.onBeat?.(beatInBar, accent, idx)
      this.clickIndex += 1
      this.nextClickAt += step
    }
  }

  private playClick(time: number, accent: boolean): void {
    const ctx = this.ctx!
    const out = this.out!
    const peak = accent ? 0.44 : 0.3

    switch (this.sound) {
      case 'wood':
        this.playWoodClick(ctx, out, time, peak, accent)
        break
      case 'shaker':
        this.playShakerClick(ctx, out, time, peak)
        break
      case 'rim':
        this.playRimClick(ctx, out, time, peak, accent)
        break
      default:
        this.playBeepClick(ctx, out, time, peak, accent)
    }
  }

  private playBeepClick(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    peak: number,
    accent: boolean,
  ): void {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = accent ? 1240 : 840
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04)
    osc.connect(gain)
    gain.connect(out)
    osc.start(time)
    osc.stop(time + 0.045)
  }

  private playWoodClick(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    peak: number,
    accent: boolean,
  ): void {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(accent ? 520 : 380, time)
    osc.frequency.exponentialRampToValueAtTime(180, time + 0.02)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(peak * 0.9, time + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)
    osc.connect(gain)
    gain.connect(out)
    osc.start(time)
    osc.stop(time + 0.055)
  }

  private playShakerClick(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    peak: number,
  ): void {
    const bufferSize = Math.floor(ctx.sampleRate * 0.04)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 5200
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(peak * 0.55, time)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.038)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(out)
    src.start(time)
    src.stop(time + 0.042)
  }

  private playRimClick(
    ctx: AudioContext,
    out: GainNode,
    time: number,
    peak: number,
    accent: boolean,
  ): void {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = accent ? 420 : 360
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1800
    filter.Q.value = 8
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(peak * 0.65, time + 0.001)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.035)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(out)
    osc.start(time)
    osc.stop(time + 0.04)
  }

  dispose(): void {
    this.setEnabled(false)
    this.onBeat = null
    this.out?.disconnect()
    this.out = null
    this.ctx = null
  }
}