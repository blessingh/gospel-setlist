import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useStageKeyboard } from '../hooks/useStageKeyboard'
import { buildStagePerformPath } from '../lib/stage/stageNavigation'
import { ChordSheetView } from '../components/ChordSheetView'
import { StageCloseIcon } from '../components/StageExitIcon'
import { StageFlankNav } from '../components/StageFlankNav'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { SongKeyLegend } from '../components/SongKeyLegend'
import { useSetlistTeamKey } from '../hooks/useSetlistTeamKey'
import { useSongTransposeKey } from '../hooks/useSongTransposeKey'
import { useSetlistSongNavigation } from '../hooks/useSetlistSongNavigation'
import { getStoredSongViewKey } from '../lib/chords/songViewKeyStore'
import { filterFavoriteKeysForSongTonality } from '../lib/chords/favoriteTransposeKeys'
import { resolveYourViewKey } from '../lib/chords/resolveSongKeys'
import { useSongs } from '../hooks/useSongs'
import { usePreferences } from '../hooks/usePreferences'
import {
  chartContentModeFromUrlParam,
  songStageQueryString,
} from '../lib/chords/chartContentMode'
import { StageTransposeQuickKeys } from '../components/StageTransposeQuickKeys'
import { StageTransposeKeyPicker } from '../components/StageTransposeKeyPicker'
import { resolveSongChartForDisplay } from '../lib/chords/transposeChartContent'
import { setlistDetailPath } from '../lib/setlists/setlistNavigation'

export function PerformPage() {
  const { songId } = useParams()
  const [searchParams] = useSearchParams()
  const { prefs } = usePreferences()
  const { getSong } = useSongs()
  const setlistId = searchParams.get('setlist')
  const setlistNav = useSetlistSongNavigation(songId, setlistId, searchParams)
  const song = songId ? getSong(songId) : undefined
  const displayTitle = song?.titleTa ?? song?.titleEn ?? 'Song'

  useDocumentTitle(song ? `Stage: ${displayTitle}` : undefined)

  const { content: chartContent, chartKey, symbolKey } = useMemo(() => {
    if (!song) return { content: '', chartKey: 'C', symbolKey: 'C' }
    return resolveSongChartForDisplay(
      song.chordproContent ?? '',
      song.originalKey,
    )
  }, [song?.chordproContent, song?.originalKey, song?.id])

  const inSetlist = Boolean(setlistId)
  const setlistTeamKey = useSetlistTeamKey(setlistId, songId)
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

  const contentMode = useMemo(
    () => chartContentModeFromUrlParam(searchParams.get('view')),
    [searchParams],
  )

  const lettersMode = prefs.notation === 'letter'
  const tonalityKey = chartKey || song?.originalKey || 'C'
  const hasStageQuickKeys =
    lettersMode &&
    filterFavoriteKeysForSongTonality(prefs.favoriteTransposeKeys, tonalityKey)
      .length > 0

  const stageKeyboard = useMemo(() => {
    if (!song) {
      return { exitPath: '', prevPath: null as string | null, nextPath: null }
    }
    const exitQuery = songStageQueryString(
      viewKey,
      contentMode,
      setlistId,
      setlistNav
        ? { shareSlug: setlistNav.shareSlug, shareFlag: setlistNav.shareFlag }
        : undefined,
    )
    const exitPath = `/songs/${song.id}?${exitQuery}`
    if (!setlistNav) {
      return { exitPath, prevPath: null, nextPath: null }
    }
    return {
      exitPath,
      prevPath: setlistNav.prevId
        ? buildStagePerformPath(setlistNav.prevId, setlistNav, contentMode)
        : null,
      nextPath: setlistNav.nextId
        ? buildStagePerformPath(setlistNav.nextId, setlistNav, contentMode)
        : null,
    }
  }, [song, viewKey, contentMode, setlistId, setlistNav])

  useStageKeyboard({
    enabled: Boolean(song),
    exitPath: stageKeyboard.exitPath,
    prevPath: stageKeyboard.prevPath,
    nextPath: stageKeyboard.nextPath,
  })

  if (!song) {
    return (
      <main id="main-content" className="perform-shell p-4" tabIndex={-1}>
        <p>Song not found.</p>
      </main>
    )
  }

  const exitQuery = songStageQueryString(
    viewKey,
    contentMode,
    setlistId,
    setlistNav
      ? { shareSlug: setlistNav.shareSlug, shareFlag: setlistNav.shareFlag }
      : undefined,
  )

  return (
    <div
      className="perform-shell perform-shell--stage fixed inset-0 z-50 flex flex-col bg-stone-950 text-stone-100"
      data-theme={prefs.theme}
    >
      <a href="#main-content" className="skip-link">
        Skip to chart
      </a>
      <header className="perform-bar perform-bar--stage">
        <Link
          to={`/songs/${song.id}?${exitQuery}`}
          className="perform-bar__exit"
          aria-label="Exit stage"
        >
          <StageCloseIcon />
        </Link>
        <div className="perform-bar__center min-w-0 flex-1">
          <h1 className="perform-bar__title truncate">{displayTitle}</h1>
          <div className="perform-bar__meta">
            {setlistNav ? (
              <p className="perform-bar__sub perform-bar__sub--setlist">
                <Link
                  to={setlistDetailPath(
                    setlistNav.setlistId,
                    setlistNav.shareSlug,
                    setlistNav.shareFlag,
                  )}
                  className="perform-bar__setlist-link"
                >
                  {setlistNav.setlistTitle}
                </Link>
                <span className="perform-bar__dot" aria-hidden>
                  ·
                </span>
                <span>
                  {setlistNav.index + 1}/{setlistNav.total}
                </span>
              </p>
            ) : null}
            <p className="perform-bar__sub perform-bar__sub--keys">
              {resolvedKeys && inSetlist ? (
                <SongKeyLegend
                  keys={resolvedKeys}
                  compact
                  dark
                  alwaysShowSetlist
                  omitYourInCompact
                />
              ) : resolvedKeys ? (
                <SongKeyLegend
                  keys={resolvedKeys}
                  compact
                  dark
                  omitYourInCompact
                />
              ) : (
                <span>
                  Original key{' '}
                  <span className="font-mono font-semibold text-stone-400">
                    {song.originalKey}
                  </span>
                </span>
              )}
            </p>
          </div>
        </div>
        {lettersMode ? (
          <div className="perform-bar__trailing">
            <StageTransposeQuickKeys
              favorites={prefs.favoriteTransposeKeys}
              songKey={tonalityKey}
              activeKey={viewKey}
              onSelect={onViewKeyChange}
            />
            {hasStageQuickKeys ? (
              <div className="perform-bar__transpose-sep" aria-hidden />
            ) : null}
            <div className="perform-bar__transpose perform-bar__transpose--picker">
              <StageTransposeKeyPicker
                value={viewKey}
                onChange={onViewKeyChange}
                aria-label="Transpose chart to this key"
              />
            </div>
          </div>
        ) : (
          <span className="perform-bar__transpose-placeholder" aria-hidden />
        )}
      </header>
      <p className="sr-only" aria-live="polite">
        Stage shortcuts: Escape or Close to exit; Left and Right arrow keys for
        previous and next song in the setlist.
      </p>
      <main
        id="main-content"
        className="perform-stage-body"
        tabIndex={-1}
      >
        <div className="perform-stage-flank">
          {setlistNav ? (
            <StageFlankNav
              nav={setlistNav}
              contentMode={contentMode}
              side="prev"
              getSongTitle={(id) => {
                const s = getSong(id)
                return s?.titleTa ?? s?.titleEn
              }}
            />
          ) : (
            <span className="stage-flank-btn stage-flank-btn--ghost" aria-hidden />
          )}
          <div className="perform-stage-chart [&_.chord-sheet-card]:border-stone-700 [&_.chord-sheet-card]:bg-stone-900 [&_.label]:text-stone-400">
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
          {setlistNav ? (
            <StageFlankNav
              nav={setlistNav}
              contentMode={contentMode}
              side="next"
              getSongTitle={(id) => {
                const s = getSong(id)
                return s?.titleTa ?? s?.titleEn
              }}
            />
          ) : (
            <span className="stage-flank-btn stage-flank-btn--ghost" aria-hidden />
          )}
        </div>
      </main>
    </div>
  )
}