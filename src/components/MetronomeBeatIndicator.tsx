import {
  CLICK_METER_CONFIG,
  clicksPerBar,
  type ClickMeterId,
  type ClickSubdivisionId,
} from '../lib/metronome/metronomeMeter'

type MetronomeBeatIndicatorProps = {
  meter: ClickMeterId
  subdivision: ClickSubdivisionId
  activeBeat: number
  accent: boolean
}

export function MetronomeBeatIndicator({
  meter,
  subdivision,
  activeBeat,
}: MetronomeBeatIndicatorProps) {
  const count = clicksPerBar(meter, subdivision)
  const cfg = CLICK_METER_CONFIG[meter]
  const subdiv =
    subdivision === 'eighth' ? 2 : subdivision === 'triplet' ? 3 : 1

  return (
    <div
      className="metronome-beats"
      role="img"
      aria-label={`${cfg.label} beat indicator`}
    >
      {Array.from({ length: count }, (_, i) => {
        const beatIndex = Math.floor(i / subdiv)
        const isAccent = cfg.accentedBeats.includes(beatIndex)
        const isActive = activeBeat === i
        return (
          <div
            key={i}
            className={`metronome-beats__dot${
              isActive ? ' metronome-beats__dot--active' : ''
            }${isAccent ? ' metronome-beats__dot--downbeat' : ''}`}
          >
            <span className="metronome-beats__num">{i + 1}</span>
          </div>
        )
      })}
    </div>
  )
}