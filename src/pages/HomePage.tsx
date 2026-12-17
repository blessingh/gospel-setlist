import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSetlists } from '../hooks/useSetlists'
import { useSongs } from '../hooks/useSongs'
import { useUserOrganizations } from '../hooks/useUserOrganizations'
import { useAuth } from '../lib/auth/AuthProvider'
import {
  filterSetlists,
  groupSundaySetlists,
} from '../data/sampleSetlists'
import { formatSundayServiceDate } from '../lib/dates/formatServiceDate'
import type { SetlistSummary, SundayServiceSlot } from '../types/setlist'
import { SUNDAY_SLOT_LABEL } from '../types/setlist'
import type { Song } from '../types/song'
import { SetlistPairReferenceShareButton } from '../components/SetlistPairReferenceShareButton'
import { IconCalendarPlusSm } from '../components/SongLibraryIcons'

function songLineTitle(song: Song | undefined): string {
  if (!song) return ''
  return (
    song.titleEn?.trim() ||
    song.titleTranslit?.trim() ||
    song.titleTa?.trim() ||
    ''
  )
}

function SundaySlotCard({
  slot,
  setlist,
  getSong,
}: {
  slot: SundayServiceSlot
  setlist: SetlistSummary | null
  getSong: (id: string) => Song | undefined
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

  const previewIds = setlist.songIds.slice(0, 4)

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
      {previewIds.length > 0 && (
        <ul className="home-slot__songs">
          {previewIds.map((id) => {
            const song = getSong(id)
            const title = songLineTitle(song)
            if (!title && !song) return null
            return (
              <li key={id} className="home-slot__song-line">
                <span className="home-slot__song-title">
                  {title || 'Song'}
                </span>
                {song?.originalKey ? (
                  <span className="home-slot__key" title="Key">
                    {song.originalKey}
                  </span>
                ) : null}
              </li>
            )
          })}
          {setlist.songCount > previewIds.length && (
            <li className="home-slot__songs-more">
              +{setlist.songCount - previewIds.length} more
            </li>
          )}
        </ul>
      )}
      <p className="home-slot__hint">Open setlist →</p>
    </Link>
  )
}

function SundayWeekSection({
  date,
  firstService,
  secondService,
  getSong,
  heading,
}: {
  date: string
  firstService: SetlistSummary | null
  secondService: SetlistSummary | null
  getSong: (id: string) => Song | undefined
  heading: string
}) {
  return (
    <section className="home-week" aria-labelledby={`sunday-${date}`}>
      <div className="home-week__head">
        <div className="home-week__head-text">
          <h2 id={`sunday-${date}`} className="home-week__title">
            {heading}
          </h2>
          <p className="home-week__date">{formatSundayServiceDate(date)}</p>
        </div>
        {(firstService || secondService) && (
          <SetlistPairReferenceShareButton
            firstService={firstService}
            secondService={secondService}
            getSong={getSong}
          />
        )}
      </div>
      <div className="home-sunday-pair" aria-label="Sunday service setlists">
        <SundaySlotCard slot="first" setlist={firstService} getSong={getSong} />
        <SundaySlotCard
          slot="second"
          setlist={secondService}
          getSong={getSong}
        />
      </div>
    </section>
  )
}

export function HomePage() {
  useDocumentTitle('Home')
  const { user } = useAuth()
  const { setlists, loading, error } = useSetlists()
  const showSkeleton = loading && setlists.length === 0
  const { getSong } = useSongs()
  const { memberships, activeOrgId } = useUserOrganizations()
  const activeOrg =
    memberships.find((m) => m.id === activeOrgId) ?? memberships[0] ?? null

  const upcoming = filterSetlists(setlists, 'upcoming')
  const favorites = filterSetlists(setlists, 'favorites')
  const { groups: sundayGroups, other: otherUpcoming } =
    groupSundaySetlists(upcoming)

  const nextSunday = sundayGroups[0]
  const followingSunday = sundayGroups[1]

  const firstService =
    nextSunday?.items.find((s) => s.sundaySlot === 'first') ?? null
  const secondService =
    nextSunday?.items.find((s) => s.sundaySlot === 'second') ?? null

  const followingFirst =
    followingSunday?.items.find((s) => s.sundaySlot === 'first') ?? null
  const followingSecond =
    followingSunday?.items.find((s) => s.sundaySlot === 'second') ?? null

  const rehearsalLists = otherUpcoming
    .filter((s) => s.kind !== 'sunday')
    .slice(0, 3)

  const totalSongsThisSunday =
    (firstService?.songCount ?? 0) + (secondService?.songCount ?? 0)

  return (
    <div className="home-minimal">
      <header className="home-welcome app-card">
        <p className="home-welcome__eyebrow">
          {activeOrg?.name ?? 'Worship team'}
        </p>
        <h1 className="home-welcome__title">
          Hello{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}
        </h1>
        <p className="home-welcome__sub">
          {nextSunday
            ? totalSongsThisSunday > 0
              ? `${totalSongsThisSunday} songs planned across both services this Sunday.`
              : 'Your Sunday setlists are ready to fill in.'
            : 'Plan 1st and 2nd service setlists when you’re ready.'}
        </p>
        {!showSkeleton && (
          <p className="home-welcome__stats text-muted text-sm">
            {upcoming.length} upcoming
            <span aria-hidden> · </span>
            {favorites.length} favorites
            {sundayGroups.length > 0 && (
              <>
                <span aria-hidden> · </span>
                {sundayGroups.length} Sunday
                {sundayGroups.length === 1 ? '' : 's'}
              </>
            )}
          </p>
        )}
      </header>

      {showSkeleton && (
        <p className="text-muted text-sm" aria-live="polite">
          Loading setlists…
        </p>
      )}

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {!showSkeleton && nextSunday && (
        <SundayWeekSection
          date={nextSunday.date}
          firstService={firstService}
          secondService={secondService}
          getSong={getSong}
          heading="This Sunday"
        />
      )}

      {!showSkeleton && !nextSunday && (
        <div className="app-card home-empty">
          <div className="home-empty__icon" aria-hidden>
            <IconCalendarPlusSm />
          </div>
          <div className="home-empty__copy">
            <h2 className="home-empty__title">Sunday setlists</h2>
            <p className="home-empty__lead">
              One place for{' '}
              <span className="home-empty__tag">1st service</span> and{' '}
              <span className="home-empty__tag">2nd service</span>.
            </p>
          </div>
          <Link to="/setlists/new" className="btn-primary home-empty__cta text-sm">
            Set up Sunday
          </Link>
        </div>
      )}

      {!showSkeleton && followingSunday && (
        <SundayWeekSection
          date={followingSunday.date}
          firstService={followingFirst}
          secondService={followingSecond}
          getSong={getSong}
          heading="Following Sunday"
        />
      )}

      {!showSkeleton && rehearsalLists.length > 0 && (
        <section className="home-more app-card" aria-labelledby="home-more-h">
          <h2 id="home-more-h" className="home-more__title">
            Also coming up
          </h2>
          <ul className="home-more__list">
            {rehearsalLists.map((list) => (
              <li key={list.id}>
                <Link to={`/setlists/${list.id}`} className="home-more__row">
                  <span className="home-more__name">{list.title}</span>
                  <span className="home-more__meta text-muted">
                    {list.serviceDate
                      ? formatSundayServiceDate(list.serviceDate)
                      : 'No date'}
                    {' · '}
                    {list.songCount} songs
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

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