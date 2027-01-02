import { useCallback, useEffect, useMemo, useState } from 'react'
import { CHROMATIC_KEYS, type ChromaticKey } from '../lib/chords/keys'
import {
  clampPadOctaveShift,
  formatPadOctaveShift,
  padDisplayLabel,
} from '../lib/pads/padKeyPitch'
import { getPadPreset, type PadPresetId } from '../lib/pads/padPresets'
import { loadPadSettings, savePadSettings, type PadSettings } from '../lib/pads/padSettings'
import {
  disposeWorshipPadEngine,
  getWorshipPadEngine,
} from '../lib/pads/worshipPadEngine'

export function useWorshipPad() {
  const engine = useMemo(() => getWorshipPadEngine(), [])
  const [settings, setSettings] = useState<PadSettings>(() => loadPadSettings())
  const [playing, setPlaying] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)

  const preset = getPadPreset(settings.presetId)
  const neutralPad = preset.neutralThird

  useEffect(() => {
    engine.setMaster(settings.master)
    engine.setReverb(settings.reverb)
    engine.setEcho(settings.echo)
    engine.setBass(settings.bass)
    engine.setFadeSeconds(settings.fadeSeconds)
    engine.setOctaveShift(settings.octaveShift)
    engine.setPreset(settings.presetId)
    engine.setToneShape({
      tone: settings.tone,
      motion: settings.motion,
      lowCut: settings.lowCut,
      chorus: settings.chorus,
    })
  }, [engine, settings])

  useEffect(() => {
    savePadSettings(settings)
  }, [settings])

  useEffect(() => {
    return () => {
      disposeWorshipPadEngine()
    }
  }, [])

  const syncPlaying = useCallback(() => {
    setPlaying(engine.isPlaying)
  }, [engine])

  const patchSettings = useCallback((patch: Partial<PadSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const selectKey = useCallback(
    async (key: ChromaticKey) => {
      setAudioError(null)
      patchSettings({ key })
      try {
        await engine.ensureReady()
        if (engine.isPlaying) {
          await engine.setKey(key, settings.minorChord)
        }
        syncPlaying()
      } catch {
        setAudioError('Could not start audio. Tap Play again after interacting with the page.')
      }
    },
    [engine, patchSettings, settings.minorChord, syncPlaying],
  )

  const selectPreset = useCallback(
    async (presetId: PadPresetId) => {
      setAudioError(null)
      patchSettings({ presetId })
      try {
        await engine.ensureReady()
        await engine.setPresetLive(presetId)
        syncPlaying()
      } catch {
        setAudioError('Could not switch pad sound.')
      }
    },
    [engine, patchSettings, syncPlaying],
  )

  const setOctaveShift = useCallback(
    async (octaveShift: number) => {
      const next = clampPadOctaveShift(octaveShift)
      if (settings.octaveShift === next) return
      engine.setOctaveShift(next)
      patchSettings({ octaveShift: next })
      if (engine.isPlaying) {
        try {
          await engine.ensureReady()
          await engine.play(settings.key, settings.minorChord, true)
          syncPlaying()
        } catch {
          setAudioError('Could not shift octave.')
        }
      }
    },
    [engine, patchSettings, settings.key, settings.minorChord, settings.octaveShift, syncPlaying],
  )

  const setMinorChord = useCallback(
    async (minorChord: boolean) => {
      if (neutralPad) return
      if (settings.minorChord === minorChord) return
      patchSettings({ minorChord })
      if (engine.isPlaying) {
        try {
          await engine.setKey(settings.key, minorChord)
          syncPlaying()
        } catch {
          setAudioError('Could not update pad sound.')
        }
      }
    },
    [engine, neutralPad, patchSettings, settings.key, settings.minorChord, syncPlaying],
  )

  const togglePlay = useCallback(async () => {
    setAudioError(null)
    try {
      await engine.ensureReady()
      if (engine.isPlaying) {
        await engine.stop()
      } else {
        await engine.play(settings.key, settings.minorChord)
      }
      syncPlaying()
    } catch {
      setAudioError('Audio is blocked until you tap Play (browser policy).')
    }
  }, [engine, settings.key, settings.minorChord, syncPlaying])

  const displayKey = neutralPad
    ? settings.key
    : padDisplayLabel(settings.key, settings.minorChord)

  const octaveLabel = formatPadOctaveShift(settings.octaveShift)

  return {
    chromaticKeys: CHROMATIC_KEYS,
    settings,
    preset,
    displayKey,
    octaveLabel,
    playing,
    audioError,
    neutralPad,
    selectKey,
    selectPreset,
    setMinorChord,
    setOctaveShift,
    bumpOctaveDown: () => void setOctaveShift(settings.octaveShift - 1),
    bumpOctaveUp: () => void setOctaveShift(settings.octaveShift + 1),
    togglePlay,
    setMaster: (master: number) => patchSettings({ master }),
    setReverb: (reverb: number) => patchSettings({ reverb }),
    setEcho: (echo: number) => patchSettings({ echo }),
    setBass: (bass: number) => patchSettings({ bass }),
    setFadeSeconds: (fadeSeconds: number) => patchSettings({ fadeSeconds }),
    setTone: (tone: number) => patchSettings({ tone }),
    setMotion: (motion: number) => patchSettings({ motion }),
    setLowCut: (lowCut: number) => patchSettings({ lowCut }),
    setChorus: (chorus: number) => patchSettings({ chorus }),
  }
}