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
import { SongChartFontControls } from '../components/SongChartFontControls'
import { SongYoutubeSearchButton } from '../components/SongYoutubeSearchButton'
import { IconStageMode } from '../components/SetlistToolbarIcons'
import { TransposeKeySelect } from '../components/TransposeKeySelect'
import { resolveSongChartForDisplay } from '../lib/chords/transposeChartContent'
import { SetlistSongKeyEditor } from '../components/SetlistSongKeyEditor'
import { SongKeyLegend } from '../components/SongKeyLegend'
import { useCatalogPermissions } from '../hooks/useCatalogPermissions'
import { useSetlists } from '../hooks/useSetlists'
import { useSetlistTeamKey } from '../hooks/useSetlistTeamKey'
import { getStoredSongViewKey } from '../lib/chords/songViewKeyStore'
import { resolveYourViewKey } from '../lib/chords/resolveSongKeys'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSongChartFontScale } from '../hooks/useSongChartFontScale'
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
  const { getSong, removeSong, toggleSongFavorite } = useSongs()
  const { canEditSetlist, updateSetlistSongTeamKey } = useSetlists()
  const setlistId = searchParams.get('setlist')
  const setlistNav = useSetlistSongNavigation(songId, setlistId, searchParams)
  const song = songId ? getSong(songId) : undefined
  const { canManageCatalog, canDeleteFromCatalog } = useCatalogPermissions()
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

  const inSetlist = Boolean(setlistId)
  const storedSetlistTeamKey = useSetlistTeamKey(setlistId, songId) ?? ''
  const setlistTeamKey = storedSetlistTeamKey || undefined
  const canEditSetlistKey =
    inSetlist && setlistId && canEditSetlist(setlistId)
  const { viewKey, onViewKeyChange } = useSongTransposeKey(song, songId, chartKey, {
    setlistTeamKey,
    inSetlistContext: inSetlist,
  })
  const resolvedKeys = useMemo(() => {
    if (!song) return null
    return resolveYourViewKey(song, {
      urlKey: searchParams.get('key'),
      savedYourKey: songId ? getStoredSongViewKey(songId) : null,
      setlistTeamKey,
      inSetlistContext: inSetlist,
    })
  }, [song, songId, searchParams, setlistTeamKey, inSetlist])
  const [contentMode, setContentMode] = useState<ChartContentMode>('chords')
  const chartFont = useSongChartFontScale()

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

  const stagePath = `/perform/${song.id}?${songStageQueryString(
    viewKey,
    contentMode,
    setlistId,
    setlistShare,
  )}`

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
      <div className="app-card song-page-head">
        <h1
          className="song-page-head__title"
          lang={song.titleTa && song.language !== 'en' ? 'ta' : undefined}
        >
          {titleForDisplay}
        </h1>

        <div className="song-page-head__subrow">
          <p className="song-page-head__meta text-muted text-sm">
            {!inSetlist && (
              <>
                Key {song.originalKey}
                {' · '}
              </>
            )}
            {song.timeSignature}
            {' · '}
            {song.language === 'ta'
              ? 'Tamil'
              : song.language === 'en'
                ? 'English'
                : 'Tamil & English'}
          </p>

          <div className="song-page-head__toolbar">
            {canManageCatalog && (
              <Link
                to={`/songs/${song.id}/edit`}
                className="song-page-icon-btn"
                title="Edit song"
                aria-label="Edit song"
              >
                <IconPencilSm />
              </Link>
            )}
            {canDeleteFromCatalog && (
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
            )}
            <ChartContentToggle
              value={contentMode}
              onChange={setContentMode}
              compact
            />
            <SongChartFontControls
              canDecrease={chartFont.canDecrease}
              canIncrease={chartFont.canIncrease}
              onDecrease={chartFont.decrease}
              onIncrease={chartFont.increase}
            />
            <SongFavoriteButton
              size="compact"
              isFavorite={!!song.isFavorite}
              onToggle={() =>
                toggleSongFavorite(song.id, !song.isFavorite)
              }
            />
            <SongYoutubeSearchButton song={song} />
            {lettersMode ? (
              <TransposeKeySelect
                value={viewKey}
                onChange={onViewKeyChange}
                className="song-page-key-select field-input field-input--compact"
                aria-label="Your key — transpose chart"
              />
            ) : null}
            <Link
              to={stagePath}
              className="song-page-icon-btn song-page-icon-btn--stage"
              title="Open stage mode"
              aria-label="Open stage mode"
            >
              <IconStageMode />
            </Link>
          </div>
        </div>

        {inSetlist && resolvedKeys && (
          <div className="song-setlist-keys song-page-head__keys">
            <SongKeyLegend
              keys={resolvedKeys}
              alwaysShowSetlist
              alwaysShowYourKey={!lettersMode}
              setlistControl={
                canEditSetlistKey && setlistId && songId ? (
                  <SetlistSongKeyEditor
                    inline
                    songOriginalKey={song.originalKey}
                    storedTeamKey={storedSetlistTeamKey}
                    onSave={(key) =>
                      updateSetlistSongTeamKey(setlistId, songId, key)
                    }
                  />
                ) : undefined
              }
            />
          </div>
        )}
      </div>

      <ChordSheetView
        chordproContent={chartContent}
        originalKey={chartKey}
        symbolKey={symbolKey}
        userKey={viewKey}
        notation={prefs.notation}
        contentMode={contentMode}
        fontScale={chartFont.scale}
        chartLabel={`Chord chart for ${titleForDisplay}`}
      />

      <div className="pb-[max(1.5rem,env(safe-area-inset-bottom))]" />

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