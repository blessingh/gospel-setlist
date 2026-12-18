import {
  CHART_CONTENT_MODES,
  CHART_CONTENT_MODE_LABEL,
  type ChartContentMode,
} from '../lib/chords/chartContentMode'

interface ChartContentToggleProps {
  value: ChartContentMode
  onChange: (mode: ChartContentMode) => void
  /** Icon-only control for tight toolbars (song page mobile) */
  compact?: boolean
}

function IconChords() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 8h4M6 12h7M6 16h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="17" cy="9" r="2.25" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="15" cy="15" r="2.25" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  )
}

function IconLyrics() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 7h10M7 11h10M7 15h7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ChartContentToggle({
  value,
  onChange,
  compact,
}: ChartContentToggleProps) {
  return (
    <div
      className={`chart-content-toggle${compact ? ' chart-content-toggle--compact' : ''}`}
      role="group"
      aria-label="Chart display"
    >
      {CHART_CONTENT_MODES.map((mode) => {
        const selected = value === mode
        const label = CHART_CONTENT_MODE_LABEL[mode]
        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={`chart-content-toggle__btn ${selected ? 'chart-content-toggle__btn--active' : ''}`}
            aria-pressed={selected}
            aria-label={label}
            title={label}
          >
            {compact ? (
              mode === 'chords' ? (
                <IconChords />
              ) : (
                <IconLyrics />
              )
            ) : (
              label
            )}
          </button>
        )
      })}
    </div>
  )
}