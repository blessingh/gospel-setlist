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
import { formatSundayServiceDate, formatServiceDate } from '../lib/dates/formatServiceDate'
import {
  christmasSetlistsForHome,
  isAdventChristmasSeason,
} from '../lib/setlists/christmasSetlist'
import type { SetlistSummary, SundayServiceSlot } from '../types/setlist'
import { SUNDAY_SLOT_LABEL } from '../types/setlist'
import type { Song } from '../types/song'
import {
  buildSetlistDisplayRows,
  formatMedleyKeys,
  formatMedleyTitle,
} from '../lib/setlists/medley'
import {
  SetlistPairReferenceShareButton,
  SetlistReferenceShareButton,
} from '../components/SetlistPairReferenceShareButton'
import { IconCalendarPlusSm } from '../components/SongLibraryIcons'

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

  const previewRows = buildSetlistDisplayRows(
    setlist.songIds,
    setlist.songMedleyIds ?? {},
  ).slice(0, 4)
  const previewSongCount = previewRows.reduce(
    (n, r) => n + r.songIds.length,
    0,
  )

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
      {previewRows.length > 0 && (
        <ul className="home-slot__songs">
          {previewRows.map((row) => {
            const lineTitle = formatMedleyTitle(row.songIds, getSong)
            const keys = formatMedleyKeys(
              row.songIds
                .map((id) => getSong(id)?.originalKey ?? '')
                .filter(Boolean),
            )
            return (
              <li
                key={row.songIds.join('-')}
                className="home-slot__song-line"
              >
                <span className="home-slot__song-title">{lineTitle}</span>
                {keys !== '—' ? (
                  <span className="home-slot__key" title="Key">
                    {keys}
                  </span>
                ) : null}
              </li>
            )
          })}
          {setlist.songCount > previewSongCount && (
            <li className="home-slot__songs-more">
              +{setlist.songCount - previewSongCount} more
            </li>
          )}
        </ul>
      )}
      <p className="home-slot__hint">Open setlist →</p>
    </Link>
  )
}

function ChristmasSetlistCard({
  setlist,
  getSong,
}: {
  setlist: SetlistSummary
  getSong: (id: string) => Song | undefined
}) {
  const previewRows = buildSetlistDisplayRows(
    setlist.songIds,
    setlist.songMedleyIds ?? {},
  ).slice(0, 4)
  const previewSongCount = previewRows.reduce(
    (n, r) => n + r.songIds.length,
    0,
  )

  return (
    <Link
      to={`/setlists/${setlist.id}`}
      className="home-slot home-slot--christmas app-card"
    >
      <p className="home-slot__label">{setlist.title}</p>
      {setlist.serviceDate ? (
        <p className="home-christmas__date">
          {formatServiceDate(setlist.serviceDate, { kind: setlist.kind })}
        </p>
      ) : (
        <p className="home-christmas__date home-christmas__date--open">
          Open date · add when you&apos;re ready
        </p>
      )}
      <p className="home-slot__count">
        {setlist.songCount}
        <span className="home-slot__count-unit">
          {setlist.songCount === 1 ? 'song' : 'songs'}
        </span>
      </p>
      {previewRows.length > 0 && (
        <ul className="home-slot__songs">
          {previewRows.map((row) => {
            const lineTitle = formatMedleyTitle(row.songIds, getSong)
            const keys = formatMedleyKeys(
              row.songIds
                .map((id) => getSong(id)?.originalKey ?? '')
                .filter(Boolean),
            )
            return (
              <li
                key={row.songIds.join('-')}
                className="home-slot__song-line"
              >
                <span className="home-slot__song-title">{lineTitle}</span>
                {keys !== '—' ? (
                  <span className="home-slot__key" title="Key">
                    {keys}
                  </span>
                ) : null}
              </li>
            )
          })}
          {setlist.songCount > previewSongCount && (
            <li className="home-slot__songs-more">
              +{setlist.songCount - previewSongCount} more
            </li>
          )}
        </ul>
      )}
      <p className="home-slot__hint">Open Christmas setlist →</p>
    </Link>
  )
}

function ChristmasHomeSection({
  setlists,
  getSong,
}: {
  setlists: SetlistSummary[]
  getSong: (id: string) => Song | undefined
}) {
  if (setlists.length === 0) return null

  const singleList = setlists.length === 1 ? setlists[0]! : null

  return (
    <section className="home-christmas" aria-labelledby="home-christmas-h">
      <div className="home-christmas__head home-week__head">
        <div className="home-week__head-text">
          <h2 id="home-christmas-h" className="home-christmas__title">
            <span className="home-christmas__star" aria-hidden>
              ✦
            </span>
            Christmas
          </h2>
        </div>
        {singleList ? (
          <SetlistReferenceShareButton setlist={singleList} getSong={getSong} />
        ) : null}
      </div>
      <div className="home-christmas__cards">
        {setlists.map((list) => (
          <div key={list.id} className="home-setlist-card-block">
            {setlists.length > 1 ? (
              <div className="home-setlist-card-block__toolbar">
                <SetlistReferenceShareButton
                  setlist={list}
                  getSong={getSong}
                />
              </div>
            ) : null}
            <ChristmasSetlistCard setlist={list} getSong={getSong} />
          </div>
        ))}
      </div>
    </section>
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
  const christmasFeatured = christmasSetlistsForHome(setlists)
  const christmasIds = new Set(christmasFeatured.map((s) => s.id))
  const festiveHome =
    isAdventChristmasSeason() || christmasFeatured.length > 0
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
    .filter((s) => s.kind !== 'sunday' && !christmasIds.has(s.id))
    .slice(0, 3)

  const totalSongsThisSunday =
    (firstService?.songCount ?? 0) + (secondService?.songCount ?? 0)

  const christmasSongTotal = christmasFeatured.reduce(
    (n, s) => n + s.songCount,
    0,
  )

  return (
    <div
      className={`home-minimal${festiveHome ? ' home-minimal--festive' : ''}`}
    >
      <header className="home-welcome app-card">
        <p className="home-welcome__eyebrow">
          {festiveHome ? (
            <>
              <span className="home-welcome__festive-mark" aria-hidden>
                ✦
              </span>{' '}
              {isAdventChristmasSeason() ? 'Christmas season' : 'Seasonal'}
              <span aria-hidden> · </span>
              {activeOrg?.name ?? 'Worship team'}
            </>
          ) : (
            (activeOrg?.name ?? 'Worship team')
          )}
        </p>
        <h1 className="home-welcome__title">
          Hello{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}
        </h1>
        <p className="home-welcome__sub">
          {christmasFeatured.length > 0 && christmasSongTotal > 0
            ? `${christmasSongTotal} songs on your Christmas setlist${christmasFeatured.length > 1 ? 's' : ''}.`
            : nextSunday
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

      {!showSkeleton && christmasFeatured.length > 0 && (
        <ChristmasHomeSection setlists={christmasFeatured} getSong={getSong} />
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
              <li key={list.id} className="home-more__item">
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
                <SetlistReferenceShareButton
                  setlist={list}
                  getSong={getSong}
                  className="home-more__share"
                />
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