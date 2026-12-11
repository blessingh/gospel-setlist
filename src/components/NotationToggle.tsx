import type { NotationMode } from '../lib/chords/renderSong'

interface NotationToggleProps {
  value: NotationMode
  onChange: (mode: NotationMode) => void
}

const MODES: { mode: NotationMode; label: string; title: string }[] = [
  { mode: 'number', label: 'Numbers', title: 'Nashville numbers (1, 4, 5)' },
  { mode: 'letter', label: 'Letters', title: 'Chord names (D, G, A)' },
]

export function NotationToggle({ value, onChange }: NotationToggleProps) {
  return (
    <div className="notation-toggle" role="group" aria-label="Chord notation">
      {MODES.map(({ mode, label, title }) => {
        const selected = value === mode
        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={`notation-icon-btn ${selected ? 'notation-icon-btn--active' : ''}`}
            aria-pressed={selected}
            aria-label={label}
            title={title}
          >
            {mode === 'number' ? <NumbersGlyph /> : <LettersGlyph />}
          </button>
        )
      })}
    </div>
  )
}

/** Three Nashville digits in a row — reads as “numbers” at small size */
function NumbersGlyph() {
  return (
    <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden>
      <text
        x="2"
        y="12"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="11"
        fontWeight="700"
        fill="currentColor"
      >
        1
      </text>
      <text
        x="9"
        y="12"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="11"
        fontWeight="700"
        fill="currentColor"
      >
        4
      </text>
      <text
        x="16"
        y="12"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="11"
        fontWeight="700"
        fill="currentColor"
      >
        5
      </text>
    </svg>
  )
}

/** Letter chord names — mirrors the number glyph layout */
function LettersGlyph() {
  return (
    <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden>
      {(['D', 'G', 'A'] as const).map((ch, i) => (
        <text
          key={ch}
          x={2 + i * 7}
          y="12"
          fontFamily="ui-monospace, Menlo, monospace"
          fontSize="11"
          fontWeight="700"
          fill="currentColor"
        >
          {ch}
        </text>
      ))}
    </svg>
  )
}