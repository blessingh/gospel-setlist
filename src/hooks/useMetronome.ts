import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  disposeMetronomeEngine,
  getMetronomeEngine,
} from '../lib/metronome/metronomeEngine'
import {
  loadMetronomeSettings,
  saveMetronomeSettings,
  type MetronomeSettings,
} from '../lib/metronome/metronomeSettings'

const TAP_GAP_MS = 2000
const MIN_TAPS = 4

export function useMetronome() {
  const engine = useMemo(() => getMetronomeEngine(), [])
  const [settings, setSettings] = useState<MetronomeSettings>(() =>
    loadMetronomeSettings(),
  )
  const [running, setRunning] = useState(false)
  const [activeBeat, setActiveBeat] = useState(-1)
  const [activeAccent, setActiveAccent] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const tapTimesRef = useRef<number[]>([])

  useEffect(() => {
    engine.setBpm(settings.bpm)
    engine.setVolume(settings.volume)
    engine.setMeter(settings.meter)
    engine.setSubdivision(settings.subdivision)
    engine.setSound(settings.sound)
  }, [engine, settings])

  useEffect(() => {
    engine.setOnBeat((beatInBar, accent) => {
      setActiveBeat(beatInBar)
      setActiveAccent(accent)
    })
    return () => engine.setOnBeat(null)
  }, [engine])

  useEffect(() => {
    saveMetronomeSettings(settings)
  }, [settings])

  useEffect(() => {
    return () => {
      disposeMetronomeEngine()
    }
  }, [])

  const patch = useCallback((partial: Partial<MetronomeSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }))
  }, [])

  const toggleRunning = useCallback(async () => {
    setAudioError(null)
    try {
      await engine.ensureReady()
      if (engine.isRunning) {
        engine.setRunning(false)
        setRunning(false)
        setActiveBeat(-1)
      } else {
        engine.setRunning(true)
        setRunning(true)
      }
    } catch {
      setAudioError('Tap Start — your browser may need a gesture before audio plays.')
    }
  }, [engine])

  const tapTempo = useCallback(() => {
    const now = Date.now()
    const recent = tapTimesRef.current.filter((t) => now - t < TAP_GAP_MS)
    recent.push(now)
    tapTimesRef.current = recent
    if (recent.length >= MIN_TAPS) {
      const intervals: number[] = []
      for (let i = 1; i < recent.length; i++) {
        intervals.push(recent[i]! - recent[i - 1]!)
      }
      const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length
      const bpm = Math.round(60_000 / avg)
      patch({ bpm })
    }
  }, [patch])

  return {
    settings,
    running,
    activeBeat,
    activeAccent,
    audioError,
    toggleRunning,
    tapTempo,
    setBpm: (bpm: number) => patch({ bpm }),
    setVolume: (volume: number) => patch({ volume }),
    setMeter: (meter: MetronomeSettings['meter']) => patch({ meter }),
    setSubdivision: (subdivision: MetronomeSettings['subdivision']) =>
      patch({ subdivision }),
    setSound: (sound: MetronomeSettings['sound']) => patch({ sound }),
  }
}