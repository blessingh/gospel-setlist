import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import {
  filterSetlists,
  groupSundaySetlists,
} from '../data/sampleSetlists'
import { useSetlists } from '../hooks/useSetlists'
import { formatSundayServiceDate } from '../lib/dates/formatServiceDate'
import type { SetlistSummary, SundayServiceSlot } from '../types/setlist'
import { SUNDAY_SLOT_LABEL } from '../types/setlist'

function SundaySlotCard({
  slot,
  setlist,
}: {
  slot: SundayServiceSlot
  setlist: SetlistSummary | null
}) {
  const label = SUNDAY_SLOT_LABEL[slot]

  if (!setlist) {
    return (
      <div
        className={`home-slot home-slot--${slot} home-slot--empty app-card`}
      >
        <p className="home-slot__label">{label}</p>
        <p className="home-slot__empty">Not created yet</p>
        <Link to="/setlists/new" className="home-slot__link text-sm underline">
          Create Sunday lists
        </Link>
      </div>
    )
  }

  return (
    <Link
      to={`/setlists/${setlist.id}`}
      className={`home-slot home-slot--${slot} app-card`}
    >
      <p className="home-slot__label">{label}</p>
      <p className="home-slot__count">
        {setlist.songCount}
        <span className="home-slot__count-unit">
          {setlist.songCount === 1 ? 'song' : 'songs'}
        </span>
      </p>
      <p className="home-slot__hint">Open setlist →</p>
    </Link>
  )
}

export function HomePage() {
  useDocumentTitle('Home')
  const { setlists } = useSetlists()
  const upcoming = filterSetlists(setlists, 'upcoming')
  const { groups: sundayGroups } = groupSundaySetlists(upcoming)
  const nextSunday = sundayGroups[0]

  const firstService =
    nextSunday?.items.find((s) => s.sundaySlot === 'first') ?? null
  const secondService =
    nextSunday?.items.find((s) => s.sundaySlot === 'second') ?? null

  return (
    <div className="home-minimal">
      <header className="home-minimal__header">
        <h1 className="home-minimal__title">Next Sunday</h1>
        {nextSunday ? (
          <p className="home-minimal__date">
            {formatSundayServiceDate(nextSunday.date)}
          </p>
        ) : (
          <p className="home-minimal__date text-muted">No upcoming pair</p>
        )}
      </header>

      <div className="home-sunday-pair" aria-label="Sunday service setlists">
        <SundaySlotCard slot="first" setlist={firstService} />
        <SundaySlotCard slot="second" setlist={secondService} />
      </div>

      <nav className="home-minimal__nav" aria-label="More">
        <Link to="/setlists">All setlists</Link>
        <span aria-hidden>·</span>
        <Link to="/songs">Songs</Link>
        <span aria-hidden>·</span>
        <Link to="/setlists/new">New Sunday</Link>
      </nav>
    </div>
  )
}