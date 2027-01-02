export function createReverbImpulse(
  ctx: AudioContext,
  durationSec: number,
  decay: number,
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec)
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  const earlyEnd = Math.floor(length * 0.028)
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel)
    for (let i = 0; i < length; i++) {
      const t = i / length
      const tail = (1 - t) ** decay
      let sample = (Math.random() * 2 - 1) * tail
      if (i < earlyEnd) {
        const early = 1 - i / earlyEnd
        sample += (Math.random() * 2 - 1) * early * 0.35
      }
      if (channel === 1 && i % 3 === 0) {
        sample *= 0.92 + (i % 7) * 0.02
      }
      data[i] = sample
    }
  }
  return impulse
}

export function createSaturationCurve(amount = 0.18): Float32Array {
  const samples = 1024
  const curve = new Float32Array(samples)
  const k = 1 + amount * 10
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1
    curve[i] = Math.tanh(x * k) / Math.tanh(k)
  }
  return curve
}

export type PadChorusNodes = {
  input: GainNode
  output: GainNode
  lfos: OscillatorNode[]
}

/** Modulated stereo chorus for wide, recorded-pad depth. */
export function createChorus(
  ctx: AudioContext,
  mix: number,
): PadChorusNodes {
  const input = ctx.createGain()
  const output = ctx.createGain()
  const dry = ctx.createGain()
  const wetL = ctx.createGain()
  const wetR = ctx.createGain()
  const wetMix = Math.min(0.72, mix)
  dry.gain.value = 1 - wetMix * 0.38
  wetL.gain.value = wetMix * 0.62
  wetR.gain.value = wetMix * 0.62

  const delayL = ctx.createDelay(0.08)
  const delayR = ctx.createDelay(0.08)
  delayL.delayTime.value = 0.021
  delayR.delayTime.value = 0.027

  const lfoL = ctx.createOscillator()
  lfoL.type = 'sine'
  lfoL.frequency.value = 0.31
  const lfoDepthL = ctx.createGain()
  lfoDepthL.gain.value = 0.0038
  lfoL.connect(lfoDepthL)
  lfoDepthL.connect(delayL.delayTime)

  const lfoR = ctx.createOscillator()
  lfoR.type = 'sine'
  lfoR.frequency.value = 0.37
  const lfoDepthR = ctx.createGain()
  lfoDepthR.gain.value = 0.0042
  lfoR.connect(lfoDepthR)
  lfoDepthR.connect(delayR.delayTime)

  const merger = ctx.createChannelMerger(2)
  input.connect(dry)
  input.connect(delayL)
  input.connect(delayR)
  dry.connect(output)
  delayL.connect(wetL)
  delayR.connect(wetR)
  wetL.connect(merger, 0, 0)
  wetR.connect(merger, 0, 1)
  merger.connect(output)

  lfoL.start()
  lfoR.start()

  return { input, output, lfos: [lfoL, lfoR] }
}

/** Very quiet band-limited air under the pad (not a separate ambience control). */
export function attachPadAirBed(
  ctx: AudioContext,
  destination: AudioNode,
  level: number,
): AudioBufferSourceNode {
  const seconds = 4
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let brown = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    brown = (brown + 0.02 * white) / 1.02
    data[i] = brown * 2.4
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true

  const hp = ctx.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 280

  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 4200
  lp.Q.value = 0.5

  const g = ctx.createGain()
  g.gain.value = Math.max(0, Math.min(0.04, level))

  src.connect(hp)
  hp.connect(lp)
  lp.connect(g)
  g.connect(destination)
  src.start()
  return src
}

/** Warm echo — church-style space (Pads Ambiente–like room chain). */
export function createPadEcho(ctx: AudioContext): {
  input: GainNode
  output: GainNode
} {
  const input = ctx.createGain()
  const output = ctx.createGain()
  const delay = ctx.createDelay(1.5)
  delay.delayTime.value = 0.46
  const wet = ctx.createGain()
  wet.gain.value = 1
  const feedback = ctx.createGain()
  feedback.gain.value = 0.34
  const damp = ctx.createBiquadFilter()
  damp.type = 'lowpass'
  damp.frequency.value = 2400
  damp.Q.value = 0.6

  input.connect(delay)
  delay.connect(damp)
  damp.connect(wet)
  wet.connect(output)
  damp.connect(feedback)
  feedback.connect(delay)

  return { input, output }
}