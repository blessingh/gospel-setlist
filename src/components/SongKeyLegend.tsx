import type { ReactNode } from 'react'
import type { ResolvedSongKeys } from '../lib/chords/resolveSongKeys'

interface SongKeyLegendProps {
  keys: ResolvedSongKeys
  /** Compact line for stage header */
  compact?: boolean
  /** Always show original + setlist (stage / setlist context) */
  alwaysShowSetlist?: boolean
  /** Hide setlist column (read-only; use {@link setlistControl} instead) */
  omitSetlist?: boolean
  /** Replace setlist value (e.g. narrow key dropdown) */
  setlistControl?: ReactNode
  /** Show your-key column even when it matches setlist */
  alwaysShowYourKey?: boolean
  /** Stage bar: hide “Yours” in compact (transpose controls show current key) */
  omitYourInCompact?: boolean
  className?: string
  dark?: boolean
}

export function SongKeyLegend({
  keys,
  compact,
  alwaysShowSetlist,
  omitSetlist,
  setlistControl,
  alwaysShowYourKey,
  omitYourInCompact,
  className = '',
  dark,
}: SongKeyLegendProps) {
  const showSetlist =
    setlistControl != null ||
    (!omitSetlist &&
      (alwaysShowSetlist ||
        keys.setlistKey !== keys.chartKey ||
        keys.setlistKey !== keys.originalKey))
  const showYour = alwaysShowYourKey || keys.yourKey !== keys.setlistKey

  const labelClass = dark
    ? 'text-stone-500'
    : 'text-muted'
  const valClass = dark
    ? 'font-mono font-semibold text-stone-300'
    : 'font-mono font-semibold'

  if (compact) {
    return (
      <span className={`song-key-legend song-key-legend--compact ${className}`}>
        <span className={labelClass}>Orig </span>
        <span className={valClass}>{keys.originalKey}</span>
        {showSetlist && (
          <>
            <span className={labelClass}> · Setlist </span>
            <span className={valClass}>{keys.setlistKey}</span>
          </>
        )}
        {showYour && !omitYourInCompact && (
          <>
            <span className={labelClass}> · Yours </span>
            <span className={valClass}>{keys.yourKey}</span>
          </>
        )}
      </span>
    )
  }

  return (
    <dl
      className={`song-key-legend song-key-legend--cols text-sm ${className}`}
    >
      <div className="song-key-legend__col">
        <dt className={`song-key-legend__label text-xs ${labelClass}`}>
          Original
        </dt>
        <dd className={`song-key-legend__value ${valClass}`}>
          {keys.originalKey}
        </dd>
      </div>
      {showSetlist && (
        <div className="song-key-legend__col song-key-legend__setlist">
          <dt className={`song-key-legend__label text-xs ${labelClass}`}>
            Setlist
          </dt>
          <dd
            className={`song-key-legend__value ${
              setlistControl ? 'song-key-legend__value--control' : valClass
            }`}
          >
            {setlistControl ?? keys.setlistKey}
          </dd>
        </div>
      )}
      {showYour && (
        <div className="song-key-legend__col">
          <dt className={`song-key-legend__label text-xs ${labelClass}`}>
            Your key
          </dt>
          <dd className={`song-key-legend__value ${valClass}`}>
            {keys.yourKey}
          </dd>
        </div>
      )}
    </dl>
  )
}