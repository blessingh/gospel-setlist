import { Link } from 'react-router-dom'
import type { ChartContentMode } from '../lib/chords/chartContentMode'
import type { SetlistSongNavigation } from '../hooks/useSetlistSongNavigation'
import { songViewQueryString } from '../lib/setlists/setlistNavigation'

interface StageFlankNavProps {
  nav: SetlistSongNavigation
  contentMode: ChartContentMode
  side: 'prev' | 'next'
  getSongTitle?: (songId: string) => string | undefined
}

export function StageFlankNav({
  nav,
  contentMode,
  side,
  getSongTitle,
}: StageFlankNavProps) {
  const songId = side === 'prev' ? nav.prevId : nav.nextId
  const label =
    songId != null
      ? (getSongTitle?.(songId) ?? (side === 'prev' ? 'Previous song' : 'Next song'))
      : null

  const className = 'stage-flank-btn'

  if (!songId) {
    return (
      <span
        className={`${className} stage-flank-btn--disabled`}
        aria-hidden
      >
        {side === 'prev' ? <ChevronPrev /> : <ChevronNext />}
      </span>
    )
  }

  const q = songViewQueryString({
    contentMode,
    setlistId: nav.setlistId,
    shareSlug: nav.shareSlug,
    shareFlag: nav.shareFlag,
  })

  return (
    <Link
      to={`/perform/${songId}?${q}`}
      className={className}
      aria-label={side === 'prev' ? `Previous: ${label}` : `Next: ${label}`}
    >
      {side === 'prev' ? <ChevronPrev /> : <ChevronNext />}
    </Link>
  )
}

function ChevronPrev() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 6l-6 6 6 6"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ChevronNext() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M10 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}