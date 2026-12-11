/** British / standard note names for the scattered hero pattern. */
type GlyphKind =
  | 'trebleClef'
  | 'semibreve'
  | 'minim'
  | 'crotchet'
  | 'quaver'
  | 'semiquaver'
  | 'beamed'
  | 'sharp'
  | 'flat'
  | 'natural'
  | 'rest'

type ScatterItem = {
  kind: GlyphKind
  x: string
  y: string
  r: number
  s: number
  o: number
  w: string
}

const HERO_SCATTER: ScatterItem[] = [
  { kind: 'trebleClef', x: '84%', y: '20%', r: 6, s: 1.08, o: 0.3, w: '2.5rem' },
  { kind: 'trebleClef', x: '10%', y: '70%', r: -14, s: 0.72, o: 0.2, w: '1.7rem' },
  { kind: 'semibreve', x: '26%', y: '18%', r: -10, s: 1, o: 0.24, w: '1.5rem' },
  { kind: 'semibreve', x: '68%', y: '82%', r: 12, s: 0.9, o: 0.2, w: '1.35rem' },
  { kind: 'minim', x: '52%', y: '10%', r: 8, s: 0.95, o: 0.22, w: '1.25rem' },
  { kind: 'minim', x: '14%', y: '42%', r: -16, s: 1, o: 0.23, w: '1.3rem' },
  { kind: 'crotchet', x: '38%', y: '34%', r: -12, s: 1, o: 0.25, w: '1.25rem' },
  { kind: 'crotchet', x: '58%', y: '52%', r: 14, s: 0.92, o: 0.22, w: '1.15rem' },
  { kind: 'crotchet', x: '90%', y: '48%', r: 20, s: 0.85, o: 0.19, w: '1.05rem' },
  { kind: 'crotchet', x: '44%', y: '76%', r: -6, s: 1.02, o: 0.24, w: '1.2rem' },
  { kind: 'quaver', x: '6%', y: '28%', r: 10, s: 1, o: 0.23, w: '1.2rem' },
  { kind: 'quaver', x: '72%', y: '36%', r: -18, s: 0.9, o: 0.21, w: '1.1rem' },
  { kind: 'quaver', x: '34%', y: '58%', r: 6, s: 1.05, o: 0.24, w: '1.25rem' },
  { kind: 'semiquaver', x: '78%', y: '62%', r: 12, s: 1, o: 0.23, w: '1.2rem' },
  { kind: 'semiquaver', x: '20%', y: '86%', r: -8, s: 0.88, o: 0.2, w: '1.05rem' },
  { kind: 'semiquaver', x: '62%', y: '14%', r: -10, s: 0.92, o: 0.21, w: '1.1rem' },
  { kind: 'beamed', x: '48%', y: '44%', r: -4, s: 0.95, o: 0.26, w: '2.75rem' },
  { kind: 'beamed', x: '8%', y: '58%', r: 8, s: 0.85, o: 0.22, w: '2.4rem' },
  { kind: 'beamed', x: '88%', y: '72%', r: -6, s: 0.8, o: 0.2, w: '2.2rem' },
  { kind: 'sharp', x: '24%', y: '46%', r: 0, s: 1, o: 0.24, w: '1.05rem' },
  { kind: 'sharp', x: '56%', y: '68%', r: 6, s: 0.9, o: 0.21, w: '0.95rem' },
  { kind: 'flat', x: '42%', y: '22%', r: -4, s: 1, o: 0.22, w: '1rem' },
  { kind: 'flat', x: '92%', y: '30%', r: 10, s: 0.88, o: 0.19, w: '0.95rem' },
  { kind: 'natural', x: '30%', y: '72%', r: 0, s: 0.95, o: 0.2, w: '1rem' },
  { kind: 'natural', x: '74%', y: '8%', r: -8, s: 0.85, o: 0.18, w: '0.9rem' },
  { kind: 'rest', x: '18%', y: '12%', r: 0, s: 1, o: 0.21, w: '1.1rem' },
  { kind: 'rest', x: '54%', y: '86%', r: 12, s: 0.9, o: 0.19, w: '1rem' },
]

function Glyph({ kind }: { kind: GlyphKind }) {
  switch (kind) {
    case 'trebleClef':
      return (
        <svg viewBox="0 0 120 280" fill="currentColor" aria-hidden>
          <path d="M72 8c-8 14-12 30-12 48 0 22 10 40 26 52-14 8-24 22-24 40 0 28 24 50 54 50 6 0 12-1 18-3-2 36-10 68-22 92-4 8-2 18 6 22 10 6 22-2 22-14 0-4-2-8-4-12 16-28 26-64 28-104 12-4 22-12 28-22 8-14 6-32-6-44-8-8-20-12-32-10-6 26-18 48-34 64 2-14 2-28 0-42-2-16-8-30-16-42 14-6 24-18 24-34 0-22-18-40-40-40-12 0-22 5-30 14 8 12 14 26 16 42 2 18 0 36-6 52z" />
        </svg>
      )
    case 'semibreve':
      return (
        <svg viewBox="0 0 36 28" fill="none" aria-hidden>
          <ellipse
            cx="18"
            cy="14"
            rx="14"
            ry="10"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </svg>
      )
    case 'minim':
      return (
        <svg viewBox="0 0 32 48" fill="currentColor" aria-hidden>
          <ellipse
            cx="11"
            cy="38"
            rx="10"
            ry="7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            transform="rotate(-22 11 38)"
          />
          <rect x="18" y="6" width="4" height="34" rx="1" />
        </svg>
      )
    case 'crotchet':
      return (
        <svg viewBox="0 0 32 48" fill="currentColor" aria-hidden>
          <ellipse cx="11" cy="38" rx="10" ry="7" transform="rotate(-22 11 38)" />
          <rect x="18" y="6" width="4" height="34" rx="1" />
        </svg>
      )
    case 'quaver':
      return (
        <svg viewBox="0 0 40 52" fill="currentColor" aria-hidden>
          <ellipse cx="12" cy="40" rx="10" ry="7" transform="rotate(-22 12 40)" />
          <rect x="19" y="8" width="4" height="34" rx="1" />
          <path d="M23 8c8 4 12-2 9-6-4 4-9 6-9 6z" />
        </svg>
      )
    case 'semiquaver':
      return (
        <svg viewBox="0 0 42 54" fill="currentColor" aria-hidden>
          <ellipse cx="12" cy="42" rx="10" ry="7" transform="rotate(-22 12 42)" />
          <rect x="19" y="8" width="4" height="36" rx="1" />
          <path d="M23 8c7 3.5 10-1.5 8-5-3.5 3.5-8 5-8 5z" />
          <path d="M23 14c7 3.5 10-1.5 8-5-3.5 3.5-8 5-8 5z" />
        </svg>
      )
    case 'beamed':
      return (
        <svg viewBox="0 0 88 52" fill="currentColor" aria-hidden>
          <rect x="4" y="10" width="72" height="7" rx="1.5" />
          <rect x="14" y="10" width="4" height="36" rx="1" />
          <rect x="38" y="10" width="4" height="36" rx="1" />
          <rect x="62" y="10" width="4" height="36" rx="1" />
          <ellipse cx="16" cy="44" rx="9" ry="6.5" transform="rotate(-20 16 44)" />
          <ellipse cx="40" cy="44" rx="9" ry="6.5" transform="rotate(-20 40 44)" />
          <ellipse cx="64" cy="44" rx="9" ry="6.5" transform="rotate(-20 64 44)" />
        </svg>
      )
    case 'sharp':
      return (
        <svg viewBox="0 0 24 36" fill="currentColor" aria-hidden>
          <path d="M9 2v11H5v4h4v7h4v-7h3l1-4h-4V2H9zm4 15v7h-4v-7h4zM15 2v11h-2V2h2z" />
        </svg>
      )
    case 'flat':
      return (
        <svg viewBox="0 0 22 40" fill="currentColor" aria-hidden>
          <path d="M14 4c-4 0-8 2-10 6v26h4V18c2-2 4-3 7-3 2 0 3 1 3 3s-1 3-3 3v4c4 0 7-2 7-7 0-5-4-8-8-8z" />
        </svg>
      )
    case 'natural':
      return (
        <svg viewBox="0 0 20 40" fill="currentColor" aria-hidden>
          <path d="M12 2L8 8v8l4-2v10l-4 2v8l8-6V16l-4 2V6l4-2V2h-4z" />
        </svg>
      )
    case 'rest':
      return (
        <svg viewBox="0 0 28 36" fill="currentColor" aria-hidden>
          <path d="M8 4c0-2 2-4 4-4 3 0 5 2 5 5 0 2-1 4-3 5 5 1 8 5 8 10 0 6-5 11-12 11H4V4h4zm0 16v8h4c3 0 5-2 5-5s-2-5-5-5H8z" />
        </svg>
      )
    default:
      return null
  }
}

export function LoginMusicHeroDecor() {
  return (
    <div className="login-notation login-notation--hero" aria-hidden>
      {HERO_SCATTER.map((item, index) => (
        <span
          key={`${item.kind}-${index}`}
          className="login-notation__glyph"
          style={{
            left: item.x,
            top: item.y,
            width: item.w,
            ['--r' as string]: `${item.r}deg`,
            ['--s' as string]: item.s,
            ['--o' as string]: item.o,
          }}
        >
          <Glyph kind={item.kind} />
        </span>
      ))}
    </div>
  )
}
