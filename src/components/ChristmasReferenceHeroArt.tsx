type SparkleKind = 'snow' | 'star'

interface SparklePlacement {
  id: string
  kind: SparkleKind
  classSuffix: string
}

const HERO_SPARKLES: SparklePlacement[] = [
  { id: '1', kind: 'snow', classSuffix: '1' },
  { id: '2', kind: 'star', classSuffix: '2' },
  { id: '3', kind: 'snow', classSuffix: '3' },
  { id: '4', kind: 'star', classSuffix: '4' },
  { id: '5', kind: 'snow', classSuffix: '5' },
  { id: '6', kind: 'star', classSuffix: '6' },
  { id: '7', kind: 'snow', classSuffix: '7' },
  { id: '8', kind: 'star', classSuffix: '8' },
]

function HeroSnowflake({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={24}
      height={24}
      role="presentation"
      aria-hidden
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      >
        <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
        <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
      </g>
    </svg>
  )
}

function HeroStar({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={24}
      height={24}
      role="presentation"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M12 2.5 14.2 9h6.5l-5.3 3.9 2 6.6L12 16.8l-5.4 3.7 2-6.6L3.3 9h6.5L12 2.5z"
      />
    </svg>
  )
}

/** Light stars & snowflakes on the Christmas share-image title band. */
export function ChristmasReferenceHeroArt() {
  return (
    <div className="setlist-ref-image-card__hero-art" aria-hidden>
      {HERO_SPARKLES.map((item) =>
        item.kind === 'snow' ? (
          <HeroSnowflake
            key={item.id}
            className={`setlist-ref-image-card__hero-sparkle setlist-ref-image-card__hero-sparkle--snow setlist-ref-image-card__hero-sparkle--${item.classSuffix}`}
          />
        ) : (
          <HeroStar
            key={item.id}
            className={`setlist-ref-image-card__hero-sparkle setlist-ref-image-card__hero-sparkle--star setlist-ref-image-card__hero-sparkle--${item.classSuffix}`}
          />
        ),
      )}
    </div>
  )
}