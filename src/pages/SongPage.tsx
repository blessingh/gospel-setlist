import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ConfirmDangerDialog } from '../components/ConfirmDangerDialog'
import { IconPencilSm, IconTrashSm } from '../components/SongLibraryIcons'
import { ChartContentToggle } from '../components/ChartContentToggle'
import { ChordSheetView } from '../components/ChordSheetView'
import {
  chartContentModeFromUrlParam,
  songStageQueryString,
  type ChartContentMode,
} from '../lib/chords/chartContentMode'
import { SongFavoriteButton } from '../components/SongFavoriteButton'
import { CHROMATIC_KEYS } from '../lib/chords/keys'
import { resolveSongChartForDisplay } from '../lib/chords/transposeChartContent'
import { useAuth } from '../lib/auth/AuthProvider'
import { isAdmin } from '../lib/auth/roles'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSongTransposeKey } from '../hooks/useSongTransposeKey'
import { usePreferences } from '../hooks/usePreferences'
import { SetlistSongNav } from '../components/SetlistSongNav'
import { useSetlistSongNavigation } from '../hooks/useSetlistSongNavigation'
import { useSongs } from '../hooks/useSongs'
import {
  formatSongDeleteError,
  SONG_DELETE_WARNINGS,
  songDeleteDescription,
} from '../lib/songs/songDeleteWarnings'

export function SongPage() {
  const { songId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { prefs } = usePreferences()
  const { user } = useAuth()
  const { getSong, removeSong, toggleSongFavorite } = useSongs()
  const setlistId = searchParams.get('setlist')
  const setlistNav = useSetlistSongNavigation(songId, setlistId, searchParams)
  const song = songId ? getSong(songId) : undefined
  const admin = isAdmin(user)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const displayTitle = song
    ? (song.titleTa ?? song.titleEn ?? 'Untitled')
    : undefined

  useDocumentTitle(displayTitle)

  const { content: chartContent, chartKey, symbolKey } = useMemo(() => {
    if (!song) return { content: '', chartKey: 'C', symbolKey: 'C' }
    return resolveSongChartForDisplay(
      song.chordproContent ?? '',
      song.originalKey,
    )
  }, [song?.chordproContent, song?.originalKey, song?.id])

  const { viewKey, onViewKeyChange } = useSongTransposeKey(song, songId, chartKey)
  const [contentMode, setContentMode] = useState<ChartContentMode>('chords')

  useEffect(() => {
    if (song) {
      setContentMode(chartContentModeFromUrlParam(searchParams.get('view')))
    }
  }, [song?.id, searchParams])

  if (!song) {
    return (
      <p>
        Song not found.{' '}
        <Link to="/songs" className="underline">
          Back to library
        </Link>
      </p>
    )
  }

  const titleForDisplay = song.titleTa ?? song.titleEn ?? 'Untitled'
  const lettersMode = prefs.notation === 'letter'

  async function confirmRemoveSong() {
    if (!songId) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await removeSong(songId)
      setDeleteOpen(false)
      navigate('/songs')
    } catch (e) {
      setDeleteError(
        formatSongDeleteError(
          e instanceof Error ? e.message : 'Could not remove song',
        ),
      )
      setDeleting(false)
    }
  }

  const setlistShare = setlistNav
    ? {
        shareSlug: setlistNav.shareSlug,
        shareFlag: setlistNav.shareFlag,
      }
    : undefined

  return (
    <div className="space-y-4">
      {setlistNav && (
        <SetlistSongNav
          nav={setlistNav}
          viewKey={viewKey}
          contentMode={contentMode}
          mode="song"
          perSongTransposeKeys
          getSongTitle={(id) => {
            const s = getSong(id)
            return s?.titleTa ?? s?.titleEn
          }}
        />
      )}
      <div className="app-card song-page-head p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1
              className="text-xl font-semibold"
              lang={song.titleTa && song.language !== 'en' ? 'ta' : undefined}
            >
              {titleForDisplay}
            </h1>
            <p className="text-muted mt-1 text-sm">
              Key {song.originalKey}
              {' · '}
              {song.timeSignature}
              {' · '}
              {song.language === 'ta'
                ? 'Tamil'
                : song.language === 'en'
                  ? 'English'
                  : 'Tamil & English'}
            </p>
          </div>
          <div className="song-page-head__tools">
            {admin && (
              <>
                <Link
                  to={`/songs/${song.id}/edit`}
                  className="song-page-icon-btn"
                  title="Edit song"
                  aria-label="Edit song"
                >
                  <IconPencilSm />
                </Link>
                <button
                  type="button"
                  className="song-page-icon-btn song-page-icon-btn--danger"
                  title="Remove from library"
                  aria-label="Remove from library"
                  onClick={() => {
                    setDeleteError(null)
                    setDeleteOpen(true)
                  }}
                >
                  <IconTrashSm />
                </button>
              </>
            )}
            <ChartContentToggle
              value={contentMode}
              onChange={setContentMode}
            />
            <SongFavoriteButton
              size="default"
              isFavorite={!!song.isFavorite}
              onToggle={() =>
                toggleSongFavorite(song.id, !song.isFavorite)
              }
            />
            {lettersMode && (
              <label className="flex items-center gap-2 text-sm">
                <span className="text-label text-xs whitespace-nowrap">
                  Transpose to
                </span>
                <select
                  value={viewKey}
                  onChange={(e) => onViewKeyChange(e.target.value)}
                  className="field-input px-3 py-2"
                  aria-label="Transpose chart to this key"
                >
                  {CHROMATIC_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </div>

      <ChordSheetView
        chordproContent={chartContent}
        originalKey={chartKey}
        symbolKey={symbolKey}
        userKey={viewKey}
        notation={prefs.notation}
        contentMode={contentMode}
        chartLabel={`Chord chart for ${titleForDisplay}`}
      />

      <div className="space-y-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <p className="text-muted text-center text-xs sm:text-right">
          Set chords vs lyrics, letter/number, and theme here before stage — stage keeps
          chart settings and adds transpose on the fly.
        </p>
        <div className="flex justify-stretch sm:justify-end">
          <Link
            to={`/perform/${song.id}?${songStageQueryString(viewKey, contentMode, setlistId, setlistShare)}`}
            className="btn-primary inline-flex w-full items-center justify-center gap-2 px-5 py-3 text-sm shadow-lg sm:w-auto sm:py-2.5"
          >
            Stage
          </Link>
        </div>
      </div>

      <ConfirmDangerDialog
        open={deleteOpen}
        title="Remove song from library?"
        description={songDeleteDescription([titleForDisplay], 1)}
        warnings={[...SONG_DELETE_WARNINGS]}
        confirmLabel="Remove song"
        busy={deleting}
        onConfirm={() => void confirmRemoveSong()}
        error={deleteError}
        onCancel={() => {
          if (!deleting) {
            setDeleteOpen(false)
            setDeleteError(null)
          }
        }}
      />
    </div>
  )
}