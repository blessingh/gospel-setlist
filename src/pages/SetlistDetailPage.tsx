import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { SetlistAddSongPanel } from '../components/SetlistAddSongPanel'
import { SetlistDetailsEditor } from '../components/SetlistDetailsEditor'
import { SetlistReferenceShareDialog } from '../components/SetlistReferenceShareDialog'
import { SetlistSongList } from '../components/SetlistSongList'
import { SetlistToolbar } from '../components/SetlistToolbar'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSongs, setSharedSongCatalog } from '../hooks/useSongs'
import { useSetlists } from '../hooks/useSetlists'
import { useAuth } from '../lib/auth/AuthProvider'
import { fetchSharedSetlistFromDb } from '../lib/supabase/setlistsApi'
import { SUNDAY_SLOT_LABEL } from '../types/setlist'
import type { SetlistSummary } from '../types/setlist'
import { findSundaySiblingSetlist } from '../lib/setlists/formatSetlistReference'
import {
  rememberSetlistNav,
  setlistOnlyQueryString,
} from '../lib/setlists/setlistNavigation'
import { SETLIST_SONG_NOTES_ENABLED } from '../lib/setlists/setlistSongNotesFeature'

export function SetlistDetailPage() {
  const { setlistId } = useParams()
  const navigate = useNavigate()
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
    removeSongFromSetlist,
    deleteSetlist,
    updateSetlist,
    updateSetlistSongNote,
    updateSetlistSongSection,
    reorderSetlist,
    combineSetlistMedley,
    splitSetlistMedley,
    toggleSetlistFavorite,
  } = useSetlists()
  const { getSong } = useSongs()

  const [referenceShareOpen, setReferenceShareOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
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

  const setlistSongQuery = useMemo(() => {
    if (!setlist) return undefined
    return setlistOnlyQueryString(
      setlist.id,
      shareSlug,
      isSharedView && !shareSlug,
    )
  }, [setlist, shareSlug, isSharedView])

  useEffect(() => {
    if (!setlist?.songIds?.length) return
    rememberSetlistNav({
      setlistId: setlist.id,
      songIds: setlist.songIds,
      setlistTitle: setlist.title,
      songTeamKeys: setlist.songTeamKeys,
    })
  }, [setlist?.id, setlist?.songIds, setlist?.title])

  const siblingSundaySetlist = useMemo(() => {
    if (!setlist) return null
    return findSundaySiblingSetlist(setlists, setlist)
  }, [setlist, setlists])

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

  const activeSetlist = setlist

  function handleDeleteSetlist() {
    if (
      !window.confirm(
        `Delete “${activeSetlist.title}”? Songs stay in the library; this cannot be undone.`,
      )
    ) {
      return
    }
    setDeleteError(null)
    setDeleting(true)
    void deleteSetlist(activeSetlist.id)
      .then(() => navigate('/setlists', { replace: true }))
      .catch((e) => {
        setDeleteError(
          e instanceof Error ? e.message : 'Could not delete setlist',
        )
      })
      .finally(() => setDeleting(false))
  }

  const songs = setlist.songIds
    .map((id, index) => {
      const song = getSong(id)
      return song ? { ...song, position: index + 1 } : null
    })
    .filter((s): s is NonNullable<typeof s> => s !== null)

  return (
    <div className="space-y-4">
      <SetlistReferenceShareDialog
        open={referenceShareOpen}
        onClose={() => setReferenceShareOpen(false)}
        setlist={setlist}
        siblingSetlist={siblingSundaySetlist}
        getSong={getSong}
      />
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
            onAddOpenChange={(open) => {
              setAddOpen(open)
              if (open) setDetailsOpen(false)
            }}
            detailsOpen={detailsOpen}
            onDetailsOpenChange={(open) => {
              setDetailsOpen(open)
              if (open) setAddOpen(false)
            }}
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
            onShareReference={() => setReferenceShareOpen(true)}
            shareSlug={shareSlug}
            shareView={isSharedView}
          />
        </div>

        {setlist.notes?.trim() && !detailsOpen && (
          <div className="setlist-notes">
            <span className="setlist-notes__label">Notes</span>
            <p className="setlist-notes__body">{setlist.notes.trim()}</p>
          </div>
        )}

        {canEdit && (
          <SetlistDetailsEditor
            setlist={setlist}
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
            onSave={(input) => updateSetlist(setlist.id, input)}
          />
        )}

        {canEdit && (
          <SetlistAddSongPanel
            songIdsInSetlist={setlist.songIds}
            open={addOpen}
            onRequestClose={() => setAddOpen(false)}
            onAddSong={(songId, section) =>
              addSongToSetlist(setlist.id, songId, section)
            }
          />
        )}
      </div>

      <SetlistSongList
        songs={songs}
        songNotes={setlist.songNotes ?? {}}
        songSections={setlist.songSections ?? {}}
        songTeamKeys={setlist.songTeamKeys ?? {}}
        songMedleyIds={setlist.songMedleyIds ?? {}}
        setlistSongQuery={setlistSongQuery}
        draggable={!!canEdit}
        onReorder={(ids) => reorderSetlist(setlist.id, ids)}
        onCombineMedley={
          canEdit
            ? (songIds) => combineSetlistMedley(setlist.id, songIds)
            : undefined
        }
        onSplitMedley={
          canEdit
            ? (songIds) => splitSetlistMedley(setlist.id, songIds)
            : undefined
        }
        onRemove={
          canEdit
            ? (songId) => removeSongFromSetlist(setlist.id, songId)
            : undefined
        }
        onSongNoteChange={
          SETLIST_SONG_NOTES_ENABLED && canEdit
            ? (songId, note) => updateSetlistSongNote(setlist.id, songId, note)
            : undefined
        }
        onSongSectionChange={
          canEdit
            ? (songId, section) =>
                updateSetlistSongSection(setlist.id, songId, section)
            : undefined
        }
        emptyMessage={
          canEdit
            ? 'No songs yet — use Add songs in the toolbar above.'
            : 'No songs in this setlist.'
        }
      />

      {canEdit && (
        <div className="space-y-2 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            className="btn-danger px-4 py-2 text-sm"
            disabled={deleting}
            onClick={handleDeleteSetlist}
          >
            {deleting ? 'Deleting…' : 'Delete setlist'}
          </button>
          {deleteError && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {deleteError}
            </p>
          )}
        </div>
      )}

      <Link to="/setlists" className="text-muted text-sm underline">
        ← All setlists
      </Link>
    </div>
  )
}