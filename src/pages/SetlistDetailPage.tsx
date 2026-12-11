import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { SetlistAddSongPanel } from '../components/SetlistAddSongPanel'
import { SetlistSongList } from '../components/SetlistSongList'
import { SetlistToolbar } from '../components/SetlistToolbar'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSongs, setSharedSongCatalog } from '../hooks/useSongs'
import { useSetlists } from '../hooks/useSetlists'
import { useAuth } from '../lib/auth/AuthProvider'
import { fetchSharedSetlistFromDb } from '../lib/supabase/setlistsApi'
import { SUNDAY_SLOT_LABEL } from '../types/setlist'
import type { SetlistSummary } from '../types/setlist'

export function SetlistDetailPage() {
  const { setlistId } = useParams()
  const [params] = useSearchParams()
  const shareSlug = params.get('s') ?? undefined
  const isSharedView = params.has('share') || params.has('s')
  const { user, supabaseReady } = useAuth()
  const {
    setlists,
    setShareEnabled,
    isUserOwned,
    canEditSetlist,
    addSongToSetlist,
    reorderSetlist,
    toggleSetlistFavorite,
  } = useSetlists()
  const { getSong } = useSongs()

  const [addOpen, setAddOpen] = useState(false)
  const [sharedSetlist, setSharedSetlist] = useState<SetlistSummary | null>(
    null,
  )
  const [sharedLoading, setSharedLoading] = useState(false)
  const [sharedError, setSharedError] = useState<string | null>(null)

  useEffect(() => {
    if (!isSharedView || !setlistId || !supabaseReady) {
      setSharedSetlist(null)
      setSharedSongCatalog(null)
      setSharedError(null)
      return
    }

    let cancelled = false
    setSharedLoading(true)
    setSharedError(null)

    void fetchSharedSetlistFromDb(setlistId, shareSlug)
      .then((payload) => {
        if (cancelled) return
        if (!payload) {
          setSharedSetlist(null)
          setSharedSongCatalog(null)
          setSharedError('This share link is invalid or no longer available.')
          return
        }
        setSharedSetlist(payload.setlist)
        setSharedSongCatalog(payload.songs)
      })
      .catch((e) => {
        if (cancelled) return
        setSharedSetlist(null)
        setSharedSongCatalog(null)
        setSharedError(
          e instanceof Error ? e.message : 'Could not load shared setlist',
        )
      })
      .finally(() => {
        if (!cancelled) setSharedLoading(false)
      })

    return () => {
      cancelled = true
      setSharedSongCatalog(null)
    }
  }, [isSharedView, setlistId, shareSlug, supabaseReady])

  const setlistFromAccount = setlists.find((s) => s.id === setlistId)
  const setlist =
    isSharedView && supabaseReady ? sharedSetlist : setlistFromAccount

  const canEditShare = setlist && isUserOwned(setlist.id)
  const canEdit = setlist && canEditSetlist(setlist.id) && !isSharedView

  useDocumentTitle(setlist?.title)

  if (isSharedView && supabaseReady && sharedLoading) {
    return (
      <p className="text-muted text-center text-sm" aria-live="polite">
        Loading shared setlist…
      </p>
    )
  }

  if (isSharedView && supabaseReady && sharedError) {
    return (
      <p
        className="text-center text-sm text-red-600 dark:text-red-400"
        role="alert"
      >
        {sharedError}
      </p>
    )
  }

  if (!setlist) {
    return (
      <p>
        Setlist not found.{' '}
        <Link to="/setlists" className="underline">
          Back
        </Link>
      </p>
    )
  }

  const songs = setlist.songIds
    .map((id, index) => {
      const song = getSong(id)
      return song ? { ...song, position: index + 1 } : null
    })
    .filter((s): s is NonNullable<typeof s> => s !== null)

  return (
    <div className="space-y-4">
      {isSharedView && (
        <p className="banner banner--info text-sm">
          Shared view — {user ? `Signed in as ${user.displayName}` : 'read-only link'}
        </p>
      )}

      <div className="setlist-detail-card app-card space-y-3 p-5">
        <p className="text-label text-xs uppercase tracking-wide">
          {setlist.scope === 'personal' ? 'Personal' : 'Team'} setlist
          {setlist.sundaySlot
            ? ` · ${SUNDAY_SLOT_LABEL[setlist.sundaySlot]}`
            : ''}
        </p>

        <div className="setlist-detail-head__title-row">
          <h1 className="setlist-detail-head__title">{setlist.title}</h1>
          <SetlistToolbar
            setlist={setlist}
            setlistId={setlist.id}
            canEdit={!!canEdit}
            addOpen={addOpen}
            onAddOpenChange={setAddOpen}
            onShareEnabledChange={
              canEditShare
                ? (enabled) => setShareEnabled(setlist.id, enabled)
                : undefined
            }
            isFavorite={!isSharedView ? setlist.isFavorite : undefined}
            onToggleFavorite={
              !isSharedView
                ? () =>
                    toggleSetlistFavorite(setlist.id, !setlist.isFavorite)
                : undefined
            }
          />
        </div>

        {canEdit && (
          <SetlistAddSongPanel
            songIdsInSetlist={setlist.songIds}
            open={addOpen}
            onRequestClose={() => setAddOpen(false)}
            onAddSong={(songId) => addSongToSetlist(setlist.id, songId)}
          />
        )}
      </div>

      <SetlistSongList
        songs={songs}
        draggable={!!canEdit}
        onReorder={(ids) => reorderSetlist(setlist.id, ids)}
        emptyMessage={
          canEdit
            ? 'No songs yet — use Add songs in the toolbar above.'
            : 'No songs in this setlist.'
        }
      />

      <Link to="/setlists" className="text-muted text-sm underline">
        ← All setlists
      </Link>
    </div>
  )
}