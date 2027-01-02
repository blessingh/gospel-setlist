interface SongChartFontControlsProps {
  canDecrease: boolean
  canIncrease: boolean
  onDecrease: () => void
  onIncrease: () => void
}

export function SongChartFontControls({
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
}: SongChartFontControlsProps) {
  return (
    <div
      className="song-chart-font-controls"
      role="group"
      aria-label="Chart text size"
    >
      <button
        type="button"
        className="song-chart-font-btn"
        disabled={!canDecrease}
        title="Smaller chart text"
        aria-label="Decrease chart text size"
        onClick={onDecrease}
      >
        A−
      </button>
      <button
        type="button"
        className="song-chart-font-btn"
        disabled={!canIncrease}
        title="Larger chart text"
        aria-label="Increase chart text size"
        onClick={onIncrease}
      >
        A+
      </button>
    </div>
  )
}