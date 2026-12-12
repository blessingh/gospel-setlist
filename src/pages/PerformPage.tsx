import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChordSheetView } from '../components/ChordSheetView'
import { NotationToggle } from '../components/NotationToggle'
import { ThemeToggle } from '../components/ThemeToggle'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSongViewKey } from '../hooks/useSongViewKey'
import { SetlistSongNav } from '../components/SetlistSongNav'
import { useSetlistSongNavigation } from '../hooks/useSetlistSongNavigation'
import { useSongs } from '../hooks/useSongs'
import { usePreferences } from '../hooks/usePreferences'
import {
  chartContentModeFromUrlParam,
  songStageQueryString,
} from '../lib/chords/chartContentMode'
import { resolveSongChartForDisplay } from '../lib/chords/transposeChartContent'
import { viewKeyForSong } from '../lib/chords/viewKeyForSong'

export function PerformPage() {
  const { songId } = useParams()
  const [searchParams] = useSearchParams()
  const { prefs, update } = usePreferences()
  const { getSong } = useSongs()
  const setlistId = searchParams.get('setlist')
  const setlistNav = useSetlistSongNavigation(songId, setlistId, searchParams)
  const song = songId ? getSong(songId) : undefined
  const { savedViewKey } = useSongViewKey(songId)
  const displayTitle = song?.titleTa ?? song?.titleEn ?? 'Song'

  useDocumentTitle(song ? `Stage: ${displayTitle}` : undefined)

  const { content: chartContent, chartKey, symbolKey } = useMemo(() => {
    if (!song) return { content: '', chartKey: 'C', symbolKey: 'C' }
    return resolveSongChartForDisplay(
      song.chordproContent ?? '',
      song.originalKey,
    )
  }, [song?.chordproContent, song?.originalKey, song?.id])

  const viewKey = useMemo(
    () =>
      viewKeyForSong(
        song,
        searchParams.get('key'),
        prefs.userKey,
        savedViewKey,
      ),
    [song, searchParams, prefs.userKey, savedViewKey],
  )

  const contentMode = useMemo(
    () => chartContentModeFromUrlParam(searchParams.get('view')),
    [searchParams],
  )

  if (!song) {
    return (
      <main id="main-content" className="perform-shell p-4" tabIndex={-1}>
        <p>Song not found.</p>
      </main>
    )
  }

  return (
    <div className="perform-shell fixed inset-0 z-50 flex flex-col bg-stone-950 text-stone-100">
      <a href="#main-content" className="skip-link">
        Skip to chart
      </a>
      <header className="perform-bar flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 px-4 py-3">
        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
          <p className="text-xs uppercase tracking-wide text-stone-400">Stage</p>
          <h1 className="truncate text-base font-medium sm:overflow-visible sm:whitespace-normal">
            {displayTitle}
          </h1>
          <p className="perform-bar__keys mt-0.5 text-xs text-stone-500">
            Original key{' '}
            <span className="font-mono font-semibold text-stone-400">
              {song.originalKey}
            </span>
          </p>
        </div>
        <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
          <NotationToggle
            value={prefs.notation}
            onChange={(notation) => update({ notation })}
          />
          <ThemeToggle
            theme={prefs.theme}
            onToggle={() =>
              update({ theme: prefs.theme === 'light' ? 'dark' : 'light' })
            }
          />
          <Link
            to={`/songs/${song.id}?${songStageQueryString(viewKey, contentMode, setlistId, setlistNav ? { shareSlug: setlistNav.shareSlug, shareFlag: setlistNav.shareFlag } : undefined)}`}
            className="perform-exit-btn rounded-lg border border-stone-600 px-3 py-2 text-sm"
          >
            Exit
          </Link>
        </div>
      </header>
      <main
        id="main-content"
        className="flex-1 overflow-y-auto p-4"
        tabIndex={-1}
      >
        <div className="mx-auto max-w-2xl [&_.chord-sheet-card]:border-stone-700 [&_.chord-sheet-card]:bg-stone-900 [&_.label]:text-stone-400">
          {setlistNav && (
            <SetlistSongNav
              nav={setlistNav}
              viewKey={viewKey}
              contentMode={contentMode}
              mode="stage"
              perSongTransposeKeys
              getSongTitle={(id) => {
                const s = getSong(id)
                return s?.titleTa ?? s?.titleEn
              }}
            />
          )}
          <ChordSheetView
            chordproContent={chartContent}
            originalKey={chartKey}
            symbolKey={symbolKey}
            userKey={viewKey}
            notation={prefs.notation}
            contentMode={contentMode}
            stage
            chartLabel={`Stage chart for ${displayTitle}`}
          />
        </div>
      </main>
    </div>
  )
}