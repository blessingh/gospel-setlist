import {
  CHART_CONTENT_MODES,
  CHART_CONTENT_MODE_LABEL,
  type ChartContentMode,
} from '../lib/chords/chartContentMode'

interface ChartContentToggleProps {
  value: ChartContentMode
  onChange: (mode: ChartContentMode) => void
}

export function ChartContentToggle({ value, onChange }: ChartContentToggleProps) {
  return (
    <div
      className="chart-content-toggle"
      role="group"
      aria-label="Chart display"
    >
      {CHART_CONTENT_MODES.map((mode) => {
        const selected = value === mode
        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={`chart-content-toggle__btn ${selected ? 'chart-content-toggle__btn--active' : ''}`}
            aria-pressed={selected}
          >
            {CHART_CONTENT_MODE_LABEL[mode]}
          </button>
        )
      })}
    </div>
  )
}