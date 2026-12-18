import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SongFavoriteButton } from '../components/SongFavoriteButton'
import {
  IconChecklistSm,
  IconGlobeSm,
  IconKeySm,
  IconPlusSm,
  IconSearchSm,
  IconSongsListSm,
  IconStarSm,
  IconTrashSm,
  SongLibraryHeroNotes,
} from '../components/SongLibraryIcons'
import { SongSearchField } from '../components/SongSearchField'
import {
  clampSongPage,
  SONGS_PAGE_SIZE,
  SongListPagination,
} from '../components/SongListPagination'
import { SONG_CATALOG_KEYS } from '../lib/chords/keys'
import { ConfirmDangerDialog } from '../components/ConfirmDangerDialog'
import {
  matchesSongLanguageFilter,
  matchesSongQuery,
} from '../lib/songs/matchesSongQuery'
import {
  SONG_DELETE_WARNINGS,
  songDeleteDescription,
} from '../lib/songs/songDeleteWarnings'
import { useCatalogPermissions } from '../hooks/useCatalogPermissions'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSetlists } from '../hooks/useSetlists'
import { useSongs } from '../hooks/useSongs'
import type { SongFilters, SongLibraryTab } from '../types/song'

export function SongLibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as SongLibraryTab) || 'all'
  const setlistId = searchParams.get('setlistId')
  const fromSetlist = searchParams.get('from') === 'setlist' && setlistId
  const { canManageCatalog, canDeleteFromCatalog } = useCatalogPermissions()
  const { songs, loading, error, toggleSongFavorite, removeSongs } =
    useSongs()
  const { setlists, addSongToSetlist, canEditSetlist } = useSetlists()
  const setlist = setlistId ? setlists.find((s) => s.id === setlistId) : undefined
  const canAddToSetlist =
    fromSetlist && setlist && canEditSetlist(setlist.id)
  const [addingId, setAddingId] = useState<string | null>(null)
  const canEditCatalog = canManageCatalog
  const canBulkDelete = canDeleteFromCatalog
  const [filters, setFilters] = useState<SongFilters>({
    query: '',
    language: 'all',
    key: 'all',
  })
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [bulkMessage, setBulkMessage] = useState<string | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  useDocumentTitle('Song library')

  const favoriteCount = useMemo(
    () => songs.filter((s) => s.isFavorite).length,
    [songs],
  )

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.language !== 'all' ||
    filters.key !== 'all' ||
    tab === 'favorites'

  const filtered = useMemo(() => {
    return songs.filter((song) => {
      if (tab === 'favorites' && !song.isFavorite) return false
      if (!matchesSongLanguageFilter(song, filters.language)) {
        return false
      }
      if (filters.key !== 'all' && song.originalKey !== filters.key) {
        return false
      }
      return matchesSongQuery(song, filters.query)
    })
  }, [filters, songs, tab])

  const pageParam = Number(searchParams.get('page') ?? '1')
  const page = clampSongPage(pageParam, filtered.length, SONGS_PAGE_SIZE)

  const paginated = useMemo(() => {
    const start = (page - 1) * SONGS_PAGE_SIZE
    return filtered.slice(start, start + SONGS_PAGE_SIZE)
  }, [filtered, page])

  useEffect(() => {
    if (pageParam !== page) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (page <= 1) next.delete('page')
          else next.set('page', String(page))
          return next
        },
        { replace: true },
      )
    }
  }, [page, pageParam, setSearchParams])

  const filteredIds = useMemo(
    () => filtered.map((s) => s.id),
    [filtered],
  )

  function clearSongListPage() {
    setSearchParams((prev) => {
      if (!prev.get('page')) return prev
      const next = new URLSearchParams(prev)
      next.delete('page')
      return next
    })
  }

  function setPage(nextPage: number) {
    const clamped = clampSongPage(nextPage, filtered.length, SONGS_PAGE_SIZE)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (clamped <= 1) next.delete('page')
      else next.set('page', String(clamped))
      return next
    })
    document.getElementById('song-library-list')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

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

  function requestDeleteSelected() {
    if (selectedIds.size === 0) return
    setBulkDeleteOpen(true)
  }

  async function deleteSelected() {
    const ids = [...selectedIds]
    if (ids.length === 0) return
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
        setBulkDeleteOpen(false)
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

      <header className="song-lib-hero page-banner page-banner--songs">
        <div className="song-lib-hero__main">
          <h1 className="song-lib-hero__title">Song library</h1>
          {!loading && (
            <p className="song-lib-hero__meta" role="status">
              {songs.length} total
              {favoriteCount > 0 ? ` · ${favoriteCount} favorites` : ''}
            </p>
          )}
        </div>
        <SongLibraryHeroNotes />
        {(canEditCatalog || canBulkDelete) && (
          <div className="song-lib-hero__actions">
            {selectMode && canBulkDelete ? (
              <div className="song-lib-select-actions">
                <label className="song-lib-select-all">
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
                  <span>
                    {selectedIds.size > 0
                      ? `${selectedIds.size} selected`
                      : 'Select all'}
                  </span>
                </label>
                <button
                  type="button"
                  className="btn-danger song-lib-select-delete"
                  disabled={selectedIds.size === 0 || bulkDeleting}
                  onClick={requestDeleteSelected}
                >
                  <IconTrashSm />
                  <span>Delete</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={bulkDeleting}
                  onClick={exitSelectMode}
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                {canBulkDelete && (
                  <button
                    type="button"
                    className="btn-secondary song-lib-icon-btn"
                    title="Select songs"
                    onClick={() => {
                      setSelectMode(true)
                      setBulkMessage(null)
                    }}
                  >
                    <IconChecklistSm />
                    <span className="sr-only">Select</span>
                  </button>
                )}
                {canEditCatalog && (
                  <Link
                    to="/songs/new"
                    className="btn-primary song-lib-icon-btn"
                    title="Add song"
                  >
                    <IconPlusSm />
                    <span>Add</span>
                  </Link>
                )}
              </>
            )}
          </div>
        )}
      </header>

      {canBulkDelete && bulkMessage && (
        <p
          className="banner banner--info text-sm"
          role="status"
        >
          {bulkMessage}
        </p>
      )}

      <div className="app-card song-lib-toolbar" role="search">
        <div
          className="song-lib-toolbar__tabs"
          role="group"
          aria-label="Library view"
        >
          <button
            type="button"
            aria-pressed={tab === 'all'}
            className={`song-lib-tab ${tab === 'all' ? 'song-lib-tab--active' : ''}`}
            onClick={() =>
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                next.delete('tab')
                next.delete('page')
                return next
              })
            }
          >
            <IconSongsListSm />
            <span>All</span>
            {!loading && songs.length > 0 && (
              <span className="song-lib-tab__count">{songs.length}</span>
            )}
          </button>
          <button
            type="button"
            aria-pressed={tab === 'favorites'}
            aria-label={
              favoriteCount > 0
                ? `Favorites, ${favoriteCount} songs`
                : 'Favorites'
            }
            className={`song-lib-tab ${tab === 'favorites' ? 'song-lib-tab--active' : ''}`}
            onClick={() =>
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                next.set('tab', 'favorites')
                next.delete('page')
                return next
              })
            }
          >
            <IconStarSm filled={tab === 'favorites'} />
            <span className="sr-only">Favorites</span>
            {!loading && favoriteCount > 0 && (
              <span className="song-lib-tab__count" aria-hidden>
                {favoriteCount}
              </span>
            )}
          </button>
        </div>

        <div className="song-lib-toolbar__filters">
          <SongSearchField
            className="song-search-field song-search-field--lib"
            placeholder="Search titles…"
            aria-label="Search songs"
            leading={<IconSearchSm />}
            value={filters.query}
            onChange={(query) => {
              setFilters((f) => ({ ...f, query }))
              clearSongListPage()
            }}
          />
          <label className="song-lib-select" title="Language">
            <IconGlobeSm />
            <select
              value={filters.language}
              aria-label="Language"
              onChange={(e) => {
                setFilters((f) => ({
                  ...f,
                  language: e.target.value as SongFilters['language'],
                }))
                clearSongListPage()
              }}
            >
              <option value="all">All</option>
              <option value="ta">Tamil</option>
              <option value="en">English</option>
              <option value="both">Bilingual</option>
            </select>
          </label>
          <label className="song-lib-select song-lib-select--key" title="Original key">
            <IconKeySm />
            <select
              value={filters.key}
              aria-label="Original key"
              onChange={(e) => {
                setFilters((f) => ({ ...f, key: e.target.value }))
                clearSongListPage()
              }}
            >
              <option value="all">Key</option>
              {SONG_CATALOG_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
        </div>

        {hasActiveFilters && !loading && filtered.length !== songs.length && (
          <p className="song-lib-toolbar__meta">
            {filtered.length} song{filtered.length === 1 ? '' : 's'} match filters
          </p>
        )}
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

      <div className="song-lib-list-shell" id="song-library-list">
      <ul className="app-list app-divide overflow-hidden">
        {paginated.map((song) => {
          const inSetlist = setlist?.songIds.includes(song.id) ?? false
          return (
            <li key={song.id}>
              <div className="flex items-stretch gap-2">
                {canBulkDelete && selectMode && (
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
                    canBulkDelete && selectMode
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
        {!loading && filtered.length === 0 && (
          <li className="text-label px-4 py-8 text-center text-sm">
            {tab === 'favorites'
              ? 'No favorite songs yet — use the star on any song in All songs.'
              : songs.length === 0
                ? 'No songs in the library yet.'
                : filters.language === 'both'
                  ? 'No bilingual songs yet — songs need both Tamil and English titles. Try All or Tamil.'
                  : 'No songs match your filters.'}
          </li>
        )}
      </ul>

      <SongListPagination
        variant="foot"
        page={page}
        totalItems={filtered.length}
        onPageChange={setPage}
      />
      </div>

      <ConfirmDangerDialog
        open={bulkDeleteOpen}
        title={
          selectedIds.size === 1
            ? 'Remove song from library?'
            : `Remove ${selectedIds.size} songs?`
        }
        description={songDeleteDescription(
          [...selectedIds].map((id) => {
            const s = songs.find((x) => x.id === id)
            return s?.titleTa ?? s?.titleEn ?? 'Untitled'
          }),
          selectedIds.size,
        )}
        warnings={[...SONG_DELETE_WARNINGS]}
        confirmLabel={
          selectedIds.size === 1 ? 'Remove song' : `Remove ${selectedIds.size} songs`
        }
        busy={bulkDeleting}
        onConfirm={() => void deleteSelected()}
        onCancel={() => {
          if (!bulkDeleting) setBulkDeleteOpen(false)
        }}
      />
    </div>
  )
}