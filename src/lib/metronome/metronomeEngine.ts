import type {
  ClickMeterId,
  ClickSoundId,
  ClickSubdivisionId,
} from './metronomeMeter'
import {
  MetronomeClickTrack,
  type MetronomeBeatListener,
} from './metronomeClickTrack'

export class MetronomeEngine {
  private ctx: AudioContext | null = null
  private click = new MetronomeClickTrack()

  get isRunning(): boolean {
    return this.click.running
  }

  async ensureReady(): Promise<void> {
    if (!this.ctx) {
      const ctx = new AudioContext()
      const master = ctx.createGain()
      master.gain.value = 1
      master.connect(ctx.destination)
      this.ctx = ctx
      this.click.attach(ctx, master)
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }
  }

  setOnBeat(listener: MetronomeBeatListener | null): void {
    this.click.setOnBeat(listener)
  }

  setRunning(on: boolean): void {
    void this.ensureReady()
    this.click.setEnabled(on)
  }

  setVolume(level: number): void {
    this.click.setVolume(level)
  }

  setBpm(bpm: number): void {
    this.click.setBpm(bpm)
  }

  setMeter(meter: ClickMeterId): void {
    this.click.setMeter(meter)
  }

  setSubdivision(subdivision: ClickSubdivisionId): void {
    this.click.setSubdivision(subdivision)
  }

  setSound(sound: ClickSoundId): void {
    this.click.setSound(sound)
  }

  dispose(): void {
    this.click.dispose()
    if (this.ctx) {
      void this.ctx.close()
    }
    this.ctx = null
  }
}

let shared: MetronomeEngine | null = null

export function getMetronomeEngine(): MetronomeEngine {
  if (!shared) shared = new MetronomeEngine()
  return shared
}

export function disposeMetronomeEngine(): void {
  shared?.dispose()
  shared = null
}