import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  filterSetlists,
  groupSundaySetlists,
} from '../data/sampleSetlists'
import { SetlistFavoriteButton } from '../components/SetlistFavoriteButton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSetlists } from '../hooks/useSetlists'
import { SUNDAY_SLOT_LABEL } from '../types/setlist'
import { formatServiceDate, formatSundayServiceDate } from '../lib/dates/formatServiceDate'
import type { SetlistSummary, SetlistTab } from '../types/setlist'

const TABS: { id: SetlistTab; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'mine', label: 'My lists' },
  { id: 'shared', label: 'Shared' },
]

function confirmDeleteSetlist(title: string): boolean {
  return window.confirm(
    `Delete “${title}”? Songs stay in the library; this cannot be undone.`,
  )
}

function SetlistRow({
  sl,
  canDelete,
  onToggleFavorite,
  onDelete,
}: {
  sl: SetlistSummary
  canDelete: boolean
  onToggleFavorite: (id: string, favorite: boolean) => void | Promise<void>
  onDelete: (id: string) => void | Promise<void>
}) {
  return (
    <div
      className={`setlist-row ${sl.scope === 'personal' ? 'setlist-row--personal' : 'setlist-row--shared'}`}
    >
      <Link to={`/setlists/${sl.id}`} className="setlist-row__link">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-medium">{sl.title}</h2>
            {sl.sundaySlot && (
              <span className="badge badge--sunday">
                {SUNDAY_SLOT_LABEL[sl.sundaySlot]}
              </span>
            )}
            <span className="badge">
              {sl.scope === 'personal' ? 'Personal' : 'Team'}
            </span>
            {sl.organizationSlug && (
              <span className="badge badge--sunday">{sl.organizationSlug}</span>
            )}
          </div>
          <p className="text-muted mt-0.5 text-sm">
            {formatServiceDate(sl.serviceDate, { kind: sl.kind })} ·{' '}
            {sl.songCount} songs
          </p>
        </div>
        <span className="setlist-row__date">
          {formatServiceDate(sl.serviceDate, { kind: sl.kind })}
        </span>
      </Link>
      <SetlistFavoriteButton
        size="compact"
        isFavorite={sl.isFavorite}
        onToggle={() => onToggleFavorite(sl.id, !sl.isFavorite)}
      />
      {canDelete && (
        <button
          type="button"
          className="setlist-row__delete"
          title="Delete setlist"
          aria-label={`Delete ${sl.title}`}
          onClick={() => {
            if (!confirmDeleteSetlist(sl.title)) return
            void onDelete(sl.id)
          }}
        >
          ×
        </button>
      )}
    </div>
  )
}

export function SetlistsPage() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as SetlistTab) || 'upcoming'
  const { setlists, toggleSetlistFavorite, deleteSetlist, canEditSetlist } =
    useSetlists()

  const lists = useMemo(() => filterSetlists(setlists, tab), [setlists, tab])

  const sundayGrouped = useMemo(() => {
    if (tab !== 'upcoming' && tab !== 'shared') return null
    const filtered = filterSetlists(setlists, tab)
    return groupSundaySetlists(filtered)
  }, [setlists, tab])

  const showSundayGroups =
    sundayGrouped &&
    sundayGrouped.groups.length > 0 &&
    (tab === 'upcoming' || tab === 'shared')

  const nonSundayInGrouped = showSundayGroups ? sundayGrouped!.other : lists

  useDocumentTitle('Setlists')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Setlists</h1>
          <p className="text-muted mt-1 text-sm">
            Standard Sunday: <strong>1st</strong> and <strong>2nd</strong> service.
            Create team or personal lists anytime.
          </p>
        </div>
        <Link to="/setlists/new" className="btn-primary px-4 py-2 text-sm">
          Create
        </Link>
      </div>

      <div className="tab-strip" role="group" aria-label="Setlist filters">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            className={`tab-chip ${tab === t.id ? 'tab-chip--active' : ''}`}
            onClick={() => setParams({ tab: t.id })}
          >
            {t.label}
          </button>
        ))}
      </div>

      {showSundayGroups && (
        <section className="space-y-4">
          {sundayGrouped!.groups.map((group) => (
            <div key={group.date} className="sunday-group app-card p-4">
              <h2 className="sunday-group__title">
                Sunday · {formatSundayServiceDate(group.date)}
              </h2>
              <ul className="mt-3 space-y-2">
                {group.items.map((sl) => (
                  <li key={sl.id}>
                    <SetlistRow
                      sl={sl}
                      canDelete={canEditSetlist(sl.id)}
                      onToggleFavorite={toggleSetlistFavorite}
                      onDelete={deleteSetlist}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {nonSundayInGrouped.length > 0 && (
        <ul className="space-y-3">
          {!showSundayGroups && <></>}
          {showSundayGroups && nonSundayInGrouped.length > 0 && (
            <h2 className="section-title">Other setlists</h2>
          )}
          {nonSundayInGrouped.map((sl) => (
            <li key={sl.id}>
              <SetlistRow
                sl={sl}
                canDelete={canEditSetlist(sl.id)}
                onToggleFavorite={toggleSetlistFavorite}
                onDelete={deleteSetlist}
              />
            </li>
          ))}
        </ul>
      )}

      {lists.length === 0 && !showSundayGroups && (
        <p className="text-muted app-card px-4 py-10 text-center text-sm">
          {tab === 'favorites' ? (
            <>
              No favorites yet — use the star on any setlist to save it here.
            </>
          ) : (
            <>
              No setlists in this view yet.{' '}
              <Link to="/setlists/new" className="underline">
                Create Sunday services
              </Link>
            </>
          )}
        </p>
      )}
    </div>
  )
}