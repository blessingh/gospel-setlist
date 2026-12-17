import { useEffect, useMemo, useState } from 'react'
import { SETLIST_ADD_PANEL_ID } from '../lib/setlistA11y'
import { SONG_CATALOG_KEYS } from '../lib/chords/keys'
import {
  matchesSongLanguageFilter,
  matchesSongQuery,
} from '../lib/songs/matchesSongQuery'
import type { SetlistSongSection } from '../lib/setlists/sections'
import { SetlistSectionMenu } from './SetlistSectionMenu'
import { SongSearchField } from './SongSearchField'
import { useSongs } from '../hooks/useSongs'
import type { Song } from '../types/song'

interface SetlistAddSongPanelProps {
  songIdsInSetlist: string[]
  onAddSong: (songId: string, section: SetlistSongSection) => Promise<void>
  open: boolean
  onRequestClose?: () => void
}

export function SetlistAddSongPanel({
  songIdsInSetlist,
  onAddSong,
  open,
  onRequestClose,
}: SetlistAddSongPanelProps) {
  const { songs, loading } = useSongs()
  const [query, setQuery] = useState('')
  const [language, setLanguage] = useState<'all' | 'ta' | 'en' | 'both'>('all')
  const [key, setKey] = useState<string>('all')
  const [addingId, setAddingId] = useState<string | null>(null)
  const [addSection, setAddSection] = useState<SetlistSongSection>('worship')
  const [message, setMessage] = useState<string | null>(null)

  const inSet = useMemo(
    () => new Set(songIdsInSetlist),
    [songIdsInSetlist],
  )

  const filtered = useMemo(() => {
    return songs.filter((song: Song) => {
      if (!matchesSongLanguageFilter(song, language)) return false
      if (key !== 'all' && song.originalKey !== key) return false
      return matchesSongQuery(song, query)
    })
  }, [key, language, query, songs])

  const showResults = query.trim().length > 0 || language !== 'all' || key !== 'all'

  async function handleAdd(songId: string) {
    setMessage(null)
    if (inSet.has(songId)) {
      setMessage('This song is already on this setlist.')
      return
    }
    setAddingId(songId)
    try {
      await onAddSong(songId, addSection)
      setMessage('Added to setlist')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not add song')
    } finally {
      setAddingId(null)
    }
  }

  function openWebSearch() {
    const q = (query.trim() || 'worship song').replace(/\s+/g, ' ')
    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(q + ' chords lyrics')}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  useEffect(() => {
    if (!open || !onRequestClose) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onRequestClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onRequestClose])

  if (!open) return null

  return (
    <div
      id={SETLIST_ADD_PANEL_ID}
      className="setlist-add-panel"
      role="region"
      aria-label="Add songs to setlist"
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
        <div className="text-sm sm:order-last sm:col-span-4">
          <span className="text-label text-xs">Add to section</span>
          <div className="mt-1.5">
            <SetlistSectionMenu
              size="md"
              value={addSection}
              ariaLabel="Section for new songs"
              onChange={setAddSection}
            />
          </div>
        </div>
        <div className="text-sm sm:col-span-1">
          <span className="sr-only">Search songs</span>
          <SongSearchField
            className="song-search-field song-search-field--setlist"
            placeholder="Search catalog…"
            aria-label="Search songs"
            value={query}
            onChange={setQuery}
            inputClassName="field-input w-full px-3 py-2"
            autoFocus
          />
        </div>
        <label className="text-sm">
          <span className="sr-only">Language</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as typeof language)}
            className="field-input w-full min-w-[5.5rem] px-3 py-2"
            aria-label="Language"
          >
            <option value="all">All langs</option>
            <option value="ta">Tamil</option>
            <option value="en">English</option>
            <option value="both">Bilingual</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Key</span>
          <select
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="field-input w-full min-w-[4.5rem] px-3 py-2"
            aria-label="Key"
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

      <p
        className={
          message
            ? `text-sm ${
                message.includes('Added')
                  ? 'text-teal-700 dark:text-teal-400'
                  : message.includes('already')
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-red-600 dark:text-red-400'
              }`
            : 'sr-only'
        }
        role={
          message?.includes('Added') || message?.includes('already')
            ? 'status'
            : message
              ? 'alert'
              : undefined
        }
        aria-live="polite"
        aria-atomic="true"
      >
        {message ?? ''}
      </p>

      <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--border)]">
        {loading && (
          <p className="text-muted px-3 py-4 text-sm">Loading songs…</p>
        )}
        {!loading && showResults && filtered.length === 0 && (
          <p className="text-muted px-3 py-4 text-sm">
            No matches.{' '}
            <button
              type="button"
              className="underline"
              onClick={openWebSearch}
            >
              Search the web
            </button>
          </p>
        )}
        {!loading && !showResults && (
          <p className="text-muted px-3 py-4 text-sm">
            Type to search, or use the library icon above.
          </p>
        )}
        <ul className="app-divide">
          {(showResults ? filtered : songs.slice(0, 12)).map((song) => {
            const already = inSet.has(song.id)
            return (
              <li key={song.id}>
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {song.titleTa ?? song.titleEn}
                    </span>
                    <span className="text-label text-xs">
                      Key {song.originalKey}
                      {song.titleEn && song.titleTa ? ` · ${song.titleEn}` : ''}
                    </span>
                  </span>
                  <button
                    type="button"
                    className={`catalog-add-btn ${already ? 'catalog-add-btn--done' : ''}`}
                    disabled={addingId === song.id}
                    aria-disabled={already}
                    onClick={() => void handleAdd(song.id)}
                  >
                    {already
                      ? 'Added'
                      : addingId === song.id
                        ? '…'
                        : 'Add'}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}