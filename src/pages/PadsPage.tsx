import type { ChromaticKey } from '../lib/chords/keys'
import { PadPlayButton } from '../components/PadPlayButton'
import { PadPresetSelect } from '../components/PadPresetSelect'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useWorshipPad } from '../hooks/useWorshipPad'

export function PadsPage() {
  useDocumentTitle('Worship pads')
  const pad = useWorshipPad()

  return (
    <div className="pads-studio">
      {pad.audioError ? (
        <p className="pads-native__error" role="alert">
          {pad.audioError}
        </p>
      ) : null}

      <section className="app-card pads-studio__stage" aria-labelledby="pads-stage-title">
        <div className="pads-studio__stage-top">
          <h1 id="pads-stage-title" className="pads-studio__title">
            Worship pads
          </h1>
          <p className={`pads-native__status${pad.playing ? ' pads-native__status--live' : ''}`}>
            {pad.playing ? 'Playing' : 'Standby'}
          </p>
        </div>

        <PadPresetSelect
          value={pad.settings.presetId}
          onChange={(id) => void pad.selectPreset(id)}
        />

        <div className="pads-studio__play-block">
          <PadPlayButton
            playing={pad.playing}
            onClick={() => void pad.togglePlay()}
          />
          <p className="pads-studio__ready-line" aria-live="polite">
            {pad.playing
              ? `Playing · ${pad.preset.label}, key of ${pad.displayKey}${pad.settings.octaveShift !== 0 ? ` · octave ${pad.octaveLabel}` : ''}`
              : `Ready: ${pad.preset.label}, key of ${pad.displayKey}${pad.settings.octaveShift !== 0 ? ` · octave ${pad.octaveLabel}` : ''}`}
          </p>
        </div>

        <p className="pads-studio__key-heading">Choose your key</p>

        <div className="pads-studio__key-strip" role="group" aria-label="Musical key">
          {pad.chromaticKeys.map((k) => {
            const selected = pad.settings.key === k
            return (
              <button
                key={k}
                type="button"
                className={`pads-studio__key-pill${selected ? ' pads-studio__key-pill--active' : ''}`}
                aria-pressed={selected}
                onClick={() => void pad.selectKey(k as ChromaticKey)}
              >
                {k}
              </button>
            )
          })}
        </div>

        {!pad.neutralPad ? (
          <div
            className="pads-studio__chord-row"
            role="group"
            aria-label="Major or minor chord"
          >
            <button
              type="button"
              className={`pads-studio__chord-btn${!pad.settings.minorChord ? ' pads-studio__chord-btn--active' : ''}`}
              aria-pressed={!pad.settings.minorChord}
              onClick={() => void pad.setMinorChord(false)}
            >
              Major
            </button>
            <button
              type="button"
              className={`pads-studio__chord-btn${pad.settings.minorChord ? ' pads-studio__chord-btn--active' : ''}`}
              aria-pressed={pad.settings.minorChord}
              onClick={() => void pad.setMinorChord(true)}
            >
              Minor
            </button>
          </div>
        ) : (
          <p className="pads-native__neutral-hint text-muted text-xs">
            Open drone has no third — works under major and minor songs.
          </p>
        )}

        <div className="pads-studio__octave-row" role="group" aria-label="Octave shift">
          <button
            type="button"
            className="pads-studio__octave-btn"
            aria-label="Octave down"
            disabled={pad.settings.octaveShift <= -2}
            onClick={() => void pad.bumpOctaveDown()}
          >
            −
          </button>
          <button
            type="button"
            className="pads-studio__octave-readout"
            title="Tap to reset octave to 0"
            disabled={pad.settings.octaveShift === 0}
            onClick={() => void pad.setOctaveShift(0)}
          >
            <span className="pads-studio__octave-label">Octave</span>
            <span className="pads-studio__octave-value">{pad.octaveLabel}</span>
          </button>
          <button
            type="button"
            className="pads-studio__octave-btn"
            aria-label="Octave up"
            disabled={pad.settings.octaveShift >= 2}
            onClick={() => void pad.bumpOctaveUp()}
          >
            +
          </button>
        </div>
        <p className="pads-studio__octave-hint text-muted text-xs">
          Shift the pad register up or down while staying in the same key.
        </p>
      </section>

      <details className="pads-studio__details app-card">
        <summary className="pads-studio__summary">Sound tools</summary>
        <div className="pads-native__mix pads-studio__details-body">
          <label className="pads-native__slider">
            <span>Brightness</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.tone * 100)}
              onChange={(e) => pad.setTone(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Motion</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.motion * 100)}
              onChange={(e) => pad.setMotion(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Low cut</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.lowCut * 100)}
              onChange={(e) => pad.setLowCut(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Chorus width</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.chorus * 100)}
              onChange={(e) => pad.setChorus(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Master</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.master * 100)}
              onChange={(e) => pad.setMaster(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Reverb</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.reverb * 100)}
              onChange={(e) => pad.setReverb(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Echo</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.echo * 100)}
              onChange={(e) => pad.setEcho(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Bass body</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(pad.settings.bass * 100)}
              onChange={(e) => pad.setBass(Number(e.target.value) / 100)}
            />
          </label>
          <label className="pads-native__slider">
            <span>Crossfade ({pad.settings.fadeSeconds.toFixed(1)}s)</span>
            <input
              type="range"
              min={5}
              max={80}
              value={Math.round(pad.settings.fadeSeconds * 10)}
              onChange={(e) => pad.setFadeSeconds(Number(e.target.value) / 10)}
            />
          </label>
        </div>
      </details>

    </div>
  )
}