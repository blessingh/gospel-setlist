import { useState } from 'react'
import { firstSetlistStagePath } from '../lib/stage/startSetlistStage'
import {
  SETLIST_ADD_PANEL_ID,
  SETLIST_DETAILS_PANEL_ID,
} from '../lib/setlistA11y'
import { buildSetlistShareUrl, copySetlistShareLink } from '../lib/share'
import type { SetlistSummary } from '../types/setlist'
import { SetlistFavoriteButton } from './SetlistFavoriteButton'
import { SetlistActionButton } from './SetlistActionButton'
import {
  IconCopied,
  IconCopy,
  IconLinkShare,
  IconEditSetlist,
  IconNewSong,
  IconSearchSongs,
  IconShareOut,
  IconSongLibrary,
  IconSongListReference,
  IconStageMode,
} from './SetlistToolbarIcons'

interface SetlistToolbarProps {
  setlist: SetlistSummary
  setlistId: string
  canEdit: boolean
  addOpen: boolean
  onAddOpenChange: (open: boolean) => void
  detailsOpen: boolean
  onDetailsOpenChange: (open: boolean) => void
  onShareEnabledChange?: (enabled: boolean) => void
  isFavorite?: boolean
  onToggleFavorite?: () => void | Promise<void>
  onShareReference?: () => void
  shareSlug?: string
  shareView?: boolean
}

export function SetlistToolbar({
  setlist,
  setlistId,
  canEdit,
  addOpen,
  onAddOpenChange,
  detailsOpen,
  onDetailsOpenChange,
  onShareEnabledChange,
  isFavorite,
  onToggleFavorite,
  onShareReference,
  shareSlug,
  shareView,
}: SetlistToolbarProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'ok' | 'fail'>('idle')
  const canShare =
    setlist.scope === 'shared' ||
    (setlist.scope === 'personal' && setlist.shareEnabled)

  const hasNativeShare =
    typeof navigator !== 'undefined' && 'share' in navigator

  async function copyLink() {
    if (!canShare) return
    const ok = await copySetlistShareLink(setlist.id, setlist.shareSlug)
    setCopyStatus(ok ? 'ok' : 'fail')
    window.setTimeout(() => setCopyStatus('idle'), 2000)
  }

  async function nativeShare() {
    if (!canShare || !hasNativeShare) return
    const url = buildSetlistShareUrl(setlist.id, setlist.shareSlug)
    try {
      await navigator.share({
        title: setlist.title,
        text: 'Worship setlist',
        url,
      })
    } catch {
      /* cancelled */
    }
  }

  const copyTooltip =
    copyStatus === 'ok'
      ? 'Link copied to clipboard'
      : copyStatus === 'fail'
        ? 'Could not copy — try again'
        : canShare
          ? 'Copy shareable link to clipboard'
          : 'Turn on link sharing to copy'

  const copyCaption =
    copyStatus === 'ok' ? 'Copied' : copyStatus === 'fail' ? 'Failed' : 'Copy'

  const stagePath = firstSetlistStagePath(setlist, {
    setlistId,
    shareSlug,
    shareFlag: Boolean(shareView && !shareSlug),
  })

  const copyLiveMessage =
    copyStatus === 'ok'
      ? 'Share link copied to clipboard'
      : copyStatus === 'fail'
        ? 'Could not copy link'
        : ''

  return (
    <div
      className="setlist-toolbar setlist-toolbar--inline"
      role="toolbar"
      aria-label="Setlist actions"
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {copyLiveMessage}
      </span>
      {onToggleFavorite != null && isFavorite != null && (
        <SetlistFavoriteButton
          isFavorite={isFavorite}
          onToggle={onToggleFavorite}
        />
      )}

      {setlist.scope === 'personal' && onShareEnabledChange && (
        <SetlistActionButton
          iconOnly
          variant="link"
          caption={setlist.shareEnabled ? 'Public' : 'Private'}
          tooltip={
            setlist.shareEnabled
              ? 'Link sharing is on — tap to turn off'
              : 'Allow anyone with the link to view this list'
          }
          active={setlist.shareEnabled}
          aria-pressed={setlist.shareEnabled}
          onClick={() => onShareEnabledChange(!setlist.shareEnabled)}
        >
          <IconLinkShare enabled={setlist.shareEnabled} />
        </SetlistActionButton>
      )}

      <SetlistActionButton
        iconOnly
        variant="copy"
        caption={copyCaption}
        tooltip={copyTooltip}
        active={copyStatus === 'ok'}
        disabled={!canShare}
        onClick={() => void copyLink()}
      >
        {copyStatus === 'ok' ? <IconCopied /> : <IconCopy />}
      </SetlistActionButton>

      {hasNativeShare && (
        <SetlistActionButton
          iconOnly
          variant="share"
          caption="Share"
          tooltip={
            canShare
              ? 'Share via Messages, WhatsApp, etc.'
              : 'Enable link sharing to share'
          }
          disabled={!canShare}
          onClick={() => void nativeShare()}
        >
          <IconShareOut />
        </SetlistActionButton>
      )}

      {onShareReference && (
        <SetlistActionButton
          iconOnly
          variant="reference"
          caption="List"
          tooltip="Preview and share song titles & keys for the team"
          onClick={onShareReference}
        >
          <IconSongListReference />
        </SetlistActionButton>
      )}

      {stagePath && (
        <SetlistActionButton
          iconOnly
          variant="stage"
          caption="Stage"
          tooltip="Open stage mode for this setlist (first song)"
          to={stagePath}
        >
          <IconStageMode />
        </SetlistActionButton>
      )}

      {canEdit && (
        <>
          <span className="setlist-toolbar__sep" aria-hidden />
          <SetlistActionButton
            iconOnly
            variant="edit"
            caption={detailsOpen ? 'Close' : 'Edit'}
            tooltip={
              detailsOpen
                ? 'Close setlist details editor'
                : 'Edit name, service date, and notes'
            }
            active={detailsOpen}
            aria-expanded={detailsOpen}
            aria-controls={SETLIST_DETAILS_PANEL_ID}
            onClick={() => onDetailsOpenChange(!detailsOpen)}
          >
            <IconEditSetlist />
          </SetlistActionButton>
          <SetlistActionButton
            iconOnly
            variant="search"
            caption={addOpen ? 'Close' : 'Add'}
            tooltip={
              addOpen
                ? 'Hide search and close add panel'
                : 'Search your catalog and add songs'
            }
            active={addOpen}
            aria-expanded={addOpen}
            aria-controls={SETLIST_ADD_PANEL_ID}
            onClick={() => onAddOpenChange(!addOpen)}
          >
            <IconSearchSongs />
          </SetlistActionButton>
          <SetlistActionButton
            iconOnly
            variant="library"
            caption="Library"
            tooltip="Browse the full song library"
            to={`/songs?from=setlist&setlistId=${encodeURIComponent(setlistId)}`}
          >
            <IconSongLibrary />
          </SetlistActionButton>
          <SetlistActionButton
            iconOnly
            variant="create"
            caption="New"
            tooltip="Create a new song and add to this list"
            to={`/songs/new?setlistId=${encodeURIComponent(setlistId)}`}
          >
            <IconNewSong />
          </SetlistActionButton>
        </>
      )}
    </div>
  )
}