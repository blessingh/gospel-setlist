import {
  BPM_MAX,
  BPM_MIN,
  CLICK_METERS,
  CLICK_METER_CONFIG,
  CLICK_SOUNDS,
  CLICK_SUBDIVISIONS,
  TEMPO_MARKINGS,
} from '../lib/metronome/metronomeMeter'
import { MetronomeBeatIndicator } from '../components/MetronomeBeatIndicator'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetronome } from '../hooks/useMetronome'

const SUBDIV_LABELS: Record<(typeof CLICK_SUBDIVISIONS)[number], string> = {
  beat: 'Quarter / beat',
  eighth: 'Eighth notes',
  triplet: 'Triplets',
}

const SOUND_LABELS: Record<(typeof CLICK_SOUNDS)[number], string> = {
  beep: 'Beep',
  wood: 'Wood block',
  shaker: 'Shaker',
  rim: 'Rim',
}

export function MetronomePage() {
  useDocumentTitle('Metronome')
  const m = useMetronome()

  return (
    <div className="metronome-page">
      {m.audioError ? (
        <p className="pads-native__error" role="alert">
          {m.audioError}
        </p>
      ) : null}

      <section className="app-card metronome-page__stage">
        <header className="metronome-page__header">
          <h1 className="text-xl font-semibold tracking-tight">Metronome</h1>
          <p className="text-muted text-sm">
            Tap tempo, time signatures, and visual beats — runs in your browser.
          </p>
        </header>

        <p className="metronome-page__bpm-display" aria-live="polite">
          {m.settings.bpm}
        </p>
        <p className="metronome-page__bpm-label">Beats per minute</p>

        <MetronomeBeatIndicator
          meter={m.settings.meter}
          subdivision={m.settings.subdivision}
          activeBeat={m.activeBeat}
          accent={m.activeAccent}
        />

        <button
          type="button"
          className={`metronome-page__start${m.running ? ' metronome-page__start--on' : ''}`}
          onClick={() => void m.toggleRunning()}
        >
          {m.running ? 'Stop metronome' : 'Start metronome'}
        </button>
      </section>

      <section className="app-card metronome-page__panel">
        <h2 className="pads-native__section-title">Tempo</h2>

        <label className="pads-native__slider">
          <span>
            {BPM_MIN} – {BPM_MAX} BPM
          </span>
          <input
            type="range"
            min={BPM_MIN}
            max={BPM_MAX}
            value={m.settings.bpm}
            onChange={(e) => m.setBpm(Number(e.target.value))}
          />
        </label>

        <label className="metronome-page__exact-bpm">
          <span className="pads-studio__field-label">Exact BPM</span>
          <input
            type="number"
            className="field-input w-full px-3 py-2 text-sm"
            min={BPM_MIN}
            max={BPM_MAX}
            value={m.settings.bpm}
            onChange={(e) => m.setBpm(Number(e.target.value))}
          />
        </label>

        <div className="pads-native__click-row">
          <button type="button" className="btn-secondary text-sm" onClick={m.tapTempo}>
            Tap tempo
          </button>
          <span className="text-muted text-xs">Tap 4+ times on the beat</span>
        </div>

        <p className="pads-studio__field-label">Tempo markings</p>
        <div className="pads-studio__chip-row">
          {TEMPO_MARKINGS.map((mark) => (
            <button
              key={mark.label}
              type="button"
              className={`pads-studio__chip${m.settings.bpm === mark.bpm ? ' pads-studio__chip--on' : ''}`}
              onClick={() => m.setBpm(mark.bpm)}
            >
              {mark.label} ({mark.bpm})
            </button>
          ))}
        </div>
      </section>

      <section className="app-card metronome-page__panel">
        <h2 className="pads-native__section-title">Time signature</h2>
        <div className="pads-studio__chip-row" role="radiogroup" aria-label="Time signature">
          {CLICK_METERS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={m.settings.meter === id}
              className={`pads-studio__chip${m.settings.meter === id ? ' pads-studio__chip--on' : ''}`}
              onClick={() => m.setMeter(id)}
              title={CLICK_METER_CONFIG[id].hint}
            >
              {CLICK_METER_CONFIG[id].label}
            </button>
          ))}
        </div>

        <p className="pads-studio__field-label">Subdivision</p>
        <div className="pads-studio__chip-row" role="radiogroup" aria-label="Subdivision">
          {CLICK_SUBDIVISIONS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={m.settings.subdivision === s}
              className={`pads-studio__chip${m.settings.subdivision === s ? ' pads-studio__chip--on' : ''}`}
              onClick={() => m.setSubdivision(s)}
            >
              {SUBDIV_LABELS[s]}
            </button>
          ))}
        </div>

        <p className="pads-studio__field-label">Click sound</p>
        <div className="pads-studio__chip-row" role="radiogroup" aria-label="Click sound">
          {CLICK_SOUNDS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={m.settings.sound === s}
              className={`pads-studio__chip${m.settings.sound === s ? ' pads-studio__chip--on' : ''}`}
              onClick={() => m.setSound(s)}
            >
              {SOUND_LABELS[s]}
            </button>
          ))}
        </div>

        <label className="pads-native__slider">
          <span>Click volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(m.settings.volume * 100)}
            onChange={(e) => m.setVolume(Number(e.target.value) / 100)}
          />
        </label>
      </section>
    </div>
  )
}