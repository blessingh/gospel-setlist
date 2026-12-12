import { Link } from 'react-router-dom'
import type { ChartContentMode } from '../lib/chords/chartContentMode'
import type { SetlistSongNavigation } from '../hooks/useSetlistSongNavigation'
import {
  setlistDetailPath,
  songViewQueryString,
} from '../lib/setlists/setlistNavigation'

interface SetlistSongNavProps {
  nav: SetlistSongNavigation
  viewKey: string
  contentMode: ChartContentMode
  /** Song detail page or stage perform route */
  mode: 'song' | 'stage'
  getSongTitle?: (songId: string) => string | undefined
  /** Load transpose from per-song memory on prev/next (no shared ?key=). */
  perSongTransposeKeys?: boolean
}

export function SetlistSongNav({
  nav,
  viewKey,
  contentMode,
  mode,
  getSongTitle,
  perSongTransposeKeys,
}: SetlistSongNavProps) {
  function hrefFor(songId: string): string {
    const q = songViewQueryString({
      viewKey: perSongTransposeKeys ? undefined : viewKey,
      contentMode,
      setlistId: nav.setlistId,
      shareSlug: nav.shareSlug,
      shareFlag: nav.shareFlag,
    })
    const path =
      mode === 'stage' ? `/perform/${songId}` : `/songs/${songId}`
    return `${path}?${q}`
  }

  const setlistHref = setlistDetailPath(
    nav.setlistId,
    nav.shareSlug,
    nav.shareFlag,
  )

  const prevLabel = nav.prevId
    ? getSongTitle?.(nav.prevId) ?? 'Previous song'
    : null
  const nextLabel = nav.nextId
    ? getSongTitle?.(nav.nextId) ?? 'Next song'
    : null

  const isStage = mode === 'stage'

  return (
    <nav
      className={
        isStage
          ? 'setlist-song-nav setlist-song-nav--stage'
          : 'setlist-song-nav app-card p-3'
      }
      aria-label="Setlist song navigation"
    >
      <div className="setlist-song-nav__meta">
        <Link
          to={setlistHref}
          className={
            isStage
              ? 'setlist-song-nav__setlist-link text-stone-400 hover:text-stone-200'
              : 'setlist-song-nav__setlist-link text-muted hover:text-[var(--text)]'
          }
        >
          ← {nav.setlistTitle}
        </Link>
        <span
          className={
            isStage
              ? 'setlist-song-nav__position text-stone-500'
              : 'setlist-song-nav__position text-muted'
          }
        >
          Song {nav.index + 1} of {nav.total}
        </span>
      </div>
      <div className="setlist-song-nav__actions">
        {nav.prevId ? (
          <Link
            to={hrefFor(nav.prevId)}
            className={
              isStage ? 'perform-exit-btn setlist-song-nav__btn' : 'btn-secondary setlist-song-nav__btn'
            }
            aria-label={`Previous: ${prevLabel}`}
          >
            ← Prev
          </Link>
        ) : (
          <span
            className={`setlist-song-nav__btn setlist-song-nav__btn--disabled ${isStage ? 'text-stone-600' : 'text-muted'}`}
            aria-hidden
          >
            ← Prev
          </span>
        )}
        {nav.nextId ? (
          <Link
            to={hrefFor(nav.nextId)}
            className={
              isStage
                ? 'perform-exit-btn setlist-song-nav__btn setlist-song-nav__btn--primary'
                : 'btn-primary setlist-song-nav__btn'
            }
            aria-label={`Next: ${nextLabel}`}
          >
            Next →
          </Link>
        ) : (
          <span
            className={`setlist-song-nav__btn setlist-song-nav__btn--disabled ${isStage ? 'text-stone-600' : 'text-muted'}`}
            aria-hidden
          >
            Next →
          </span>
        )}
      </div>
    </nav>
  )
}