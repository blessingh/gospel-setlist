import { useMemo, useState, type ChangeEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SongFavoriteButton } from '../components/SongFavoriteButton'
import { SONG_CATALOG_KEYS } from '../lib/chords/keys'
import { matchesSongQuery } from '../lib/songs/matchesSongQuery'
import { useAuth } from '../lib/auth/AuthProvider'
import { isAdmin } from '../lib/auth/roles'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSetlists } from '../hooks/useSetlists'
import { useSongs } from '../hooks/useSongs'
import type { SongFilters, SongLibraryTab } from '../types/song'

const SONG_TABS: { id: SongLibraryTab; label: string }[] = [
  { id: 'all', label: 'All songs' },
  { id: 'favorites', label: 'Favorites' },
]

export function SongLibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as SongLibraryTab) || 'all'
  const setlistId = searchParams.get('setlistId')
  const fromSetlist = searchParams.get('from') === 'setlist' && setlistId
  const { user } = useAuth()
  const { songs, loading, error, toggleSongFavorite, removeSongs } =
    useSongs()
  const { setlists, addSongToSetlist, canEditSetlist } = useSetlists()
  const setlist = setlistId ? setlists.find((s) => s.id === setlistId) : undefined
  const canAddToSetlist =
    fromSetlist && setlist && canEditSetlist(setlist.id)
  const [addingId, setAddingId] = useState<string | null>(null)
  const admin = isAdmin(user)
  const [filters, setFilters] = useState<SongFilters>({
    query: '',
    language: 'all',
    key: 'all',
  })
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [bulkMessage, setBulkMessage] = useState<string | null>(null)

  useDocumentTitle('Song library')

  const filtered = useMemo(() => {
    return songs.filter((song) => {
      if (tab === 'favorites' && !song.isFavorite) return false
      if (filters.language !== 'all' && song.language !== filters.language) {
        return false
      }
      if (filters.key !== 'all' && song.originalKey !== filters.key) {
        return false
      }
      return matchesSongQuery(song, filters.query)
    })
  }, [filters, songs, tab])

  const filteredIds = useMemo(
    () => filtered.map((s) => s.id),
    [filtered],
  )

  const allFilteredSelected =
    filtered.length > 0 && filteredIds.every((id) => selectedIds.has(id))
  const someFilteredSelected =
    !allFilteredSelected && filteredIds.some((id) => selectedIds.has(id))

  function exitSelectMode() {
    setSelectMode(false)
    setSelectedIds(new Set())
    setBulkMessage(null)
  }

  function toggleSongSelected(songId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(songId)) next.delete(songId)
      else next.add(songId)
      return next
    })
  }

  function onSelectAllChange(e: ChangeEvent<HTMLInputElement>) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (e.target.checked) {
        for (const id of filteredIds) next.add(id)
      } else {
        for (const id of filteredIds) next.delete(id)
      }
      return next
    })
  }

  async function deleteSelected() {
    const ids = [...selectedIds]
    if (ids.length === 0) return
    if (
      !window.confirm(
        `Remove ${ids.length} song${ids.length === 1 ? '' : 's'} from the library? Songs used on setlists may not delete. This cannot be undone.`,
      )
    ) {
      return
    }
    setBulkDeleting(true)
    setBulkMessage(null)
    try {
      const { removed, failed } = await removeSongs(ids)
      setSelectedIds((prev) => {
        const next = new Set(prev)
        for (const id of removed) next.delete(id)
        return next
      })
      if (failed.length === 0) {
        setBulkMessage(
          `Removed ${removed.length} song${removed.length === 1 ? '' : 's'}.`,
        )
        if (removed.length === ids.length) {
          exitSelectMode()
        }
      } else if (removed.length === 0) {
        setBulkMessage(
          failed[0]?.message.includes('violates foreign key') ||
            failed[0]?.message.toLowerCase().includes('restrict')
            ? 'Could not delete — remove these songs from setlists first.'
            : failed.map((f) => f.message).join(' · '),
        )
      } else {
        setBulkMessage(
          `Removed ${removed.length}; ${failed.length} could not be deleted (often still on a setlist).`,
        )
      }
    } catch (e) {
      setBulkMessage(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setBulkDeleting(false)
    }
  }

  async function addToSetlist(songId: string) {
    if (!setlistId) return
    setAddingId(songId)
    try {
      await addSongToSetlist(setlistId, songId)
    } finally {
      setAddingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {canAddToSetlist && setlist && (
        <p className="banner banner--info flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            Pick songs for <strong>{setlist.title}</strong>
          </span>
          <Link
            to={`/setlists/${setlist.id}`}
            className="underline"
          >
            Back to setlist
          </Link>
        </p>
      )}

      <div className="page-banner page-banner--songs">
        <h1 className="text-2xl font-semibold">Song library</h1>
        <p className="mt-1 text-sm opacity-90">
          Search Tamil, English, or transliterated titles.
        </p>
      </div>

      {admin && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {selectMode ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 shrink-0"
                  checked={allFilteredSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someFilteredSelected
                  }}
                  onChange={onSelectAllChange}
                  disabled={filtered.length === 0 || bulkDeleting}
                  aria-label="Select all songs in this list"
                />
                <span className="text-label">
                  {selectedIds.size > 0
                    ? `${selectedIds.size} selected`
                    : 'Select songs'}
                </span>
              </label>
              <button
                type="button"
                className="btn-danger px-3 py-1.5 text-sm"
                disabled={selectedIds.size === 0 || bulkDeleting}
                onClick={() => void deleteSelected()}
              >
                {bulkDeleting ? 'Removing…' : 'Delete selected'}
              </button>
              <button
                type="button"
                className="btn-secondary px-3 py-1.5 text-sm"
                disabled={bulkDeleting}
                onClick={exitSelectMode}
              >
                Done
              </button>
            </div>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {!selectMode && (
              <button
                type="button"
                className="btn-secondary px-4 py-2 text-sm"
                onClick={() => {
                  setSelectMode(true)
                  setBulkMessage(null)
                }}
              >
                Select
              </button>
            )}
            <Link to="/songs/new" className="btn-primary px-4 py-2 text-sm">
              Add song
            </Link>
          </div>
        </div>
      )}

      {admin && bulkMessage && (
        <p
          className="banner banner--info text-sm"
          role="status"
        >
          {bulkMessage}
        </p>
      )}

      <div
        className="tab-strip"
        role="group"
        aria-label="Song library filters"
      >
        {SONG_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            className={`tab-chip ${tab === t.id ? 'tab-chip--active' : ''}`}
            onClick={() =>
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                if (t.id === 'all') next.delete('tab')
                else next.set('tab', t.id)
                return next
              })
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="app-card grid gap-3 p-4 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">
          <span className="text-label mb-1 block text-xs">Search</span>
          <input
            type="search"
            placeholder="Tamil, English, translit…"
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            className="field-input w-full px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="text-label mb-1 block text-xs">Language</span>
          <select
            value={filters.language}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                language: e.target.value as SongFilters['language'],
              }))
            }
            className="field-input w-full px-3 py-2"
          >
            <option value="all">All</option>
            <option value="ta">Tamil</option>
            <option value="en">English</option>
            <option value="both">Both</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="text-label mb-1 block text-xs">Original key</span>
          <select
            value={filters.key}
            onChange={(e) => setFilters((f) => ({ ...f, key: e.target.value }))}
            className="field-input w-full px-3 py-2"
          >
            <option value="all">All keys</option>
            {SONG_CATALOG_KEYS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div aria-live="polite" aria-atomic="true">
        {loading && (
          <p className="text-muted text-center text-sm">Loading songs…</p>
        )}
        {error && (
          <p
            className="text-center text-sm text-red-600 dark:text-red-400"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>

      <ul className="app-list app-divide overflow-hidden">
        {filtered.map((song) => {
          const inSetlist = setlist?.songIds.includes(song.id) ?? false
          return (
            <li key={song.id}>
              <div className="flex items-stretch gap-2">
                {admin && selectMode && (
                  <label className="flex cursor-pointer items-center pl-3">
                    <input
                      type="checkbox"
                      className="size-4 shrink-0"
                      checked={selectedIds.has(song.id)}
                      disabled={bulkDeleting}
                      aria-label={`Select ${song.titleTa ?? song.titleEn ?? 'song'}`}
                      onChange={() => toggleSongSelected(song.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </label>
                )}
                <Link
                  to={`/songs/${song.id}`}
                  className="song-list-row min-w-0 flex-1 px-4 py-3 transition"
                  onClick={
                    admin && selectMode
                      ? (e) => {
                          e.preventDefault()
                          toggleSongSelected(song.id)
                        }
                      : undefined
                  }
                >
                  <div className="font-medium">
                    <span
                      className={`lang-dot lang-dot--${song.language}`}
                      aria-hidden
                    />
                    {song.titleTa ?? song.titleEn}
                  </div>
                  <div className="text-label text-sm">
                    {song.titleEn && song.titleTa ? `${song.titleEn} · ` : ''}
                    Key {song.originalKey} · {song.timeSignature} ·{' '}
                    {song.language === 'ta' ? 'Tamil' : 'English'}
                  </div>
                </Link>
                <div className="flex items-center gap-1 pr-2">
                  <SongFavoriteButton
                    isFavorite={!!song.isFavorite}
                    onToggle={() =>
                      toggleSongFavorite(song.id, !song.isFavorite)
                    }
                  />
                  {canAddToSetlist && (
                    <button
                      type="button"
                      className={`catalog-add-btn ${inSetlist ? 'catalog-add-btn--done' : ''}`}
                      disabled={inSetlist || addingId === song.id}
                      onClick={() => void addToSetlist(song.id)}
                    >
                      {inSetlist
                        ? 'Added'
                        : addingId === song.id
                          ? '…'
                          : 'Add'}
                    </button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
        {filtered.length === 0 && (
          <li className="text-label px-4 py-8 text-center text-sm">
            {tab === 'favorites'
              ? 'No favorite songs yet — use the star on any song in All songs.'
              : 'No songs match your filters.'}
          </li>
        )}
      </ul>
    </div>
  )
}