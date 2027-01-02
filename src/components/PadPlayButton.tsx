type PadPlayButtonProps = {
  playing: boolean
  onClick: () => void
  label?: string
}

export function PadPlayButton({ playing, onClick, label }: PadPlayButtonProps) {
  const aria = playing ? 'Fade out pad' : 'Play pad'

  return (
    <button
      type="button"
      className={`pads-studio__playOrb${playing ? ' pads-studio__playOrb--playing' : ''}`}
      onClick={onClick}
      aria-label={label ?? aria}
      title={aria}
    >
      {playing ? <StopGlyph /> : <PlayGlyph />}
    </button>
  )
}

function PlayGlyph() {
  return (
    <svg
      className="pads-studio__playOrb-glyph"
      viewBox="0 0 48 48"
      width={44}
      height={44}
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M18 14.2c0-1.15 1.25-1.88 2.26-1.32l14.8 9c1.02.62 1.02 2.02 0 2.64l-14.8 9c-1.01.58-2.26-.15-2.26-1.32v-18z"
      />
    </svg>
  )
}

function StopGlyph() {
  return (
    <svg
      className="pads-studio__playOrb-glyph"
      viewBox="0 0 48 48"
      width={44}
      height={44}
      aria-hidden
    >
      <rect
        x="16"
        y="16"
        width="16"
        height="16"
        rx="2"
        fill="currentColor"
      />
    </svg>
  )
}