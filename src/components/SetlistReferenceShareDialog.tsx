import { useEffect, useMemo, useRef, useState } from 'react'
import {
  formatSetlistsReferenceText,
  setlistsForReferenceShare,
} from '../lib/setlists/formatSetlistReference'
import type { SetlistSummary } from '../types/setlist'
import type { Song } from '../types/song'

interface SetlistReferenceShareDialogProps {
  open: boolean
  onClose: () => void
  setlist: SetlistSummary
  siblingSetlist: SetlistSummary | null
  getSong: (id: string) => Song | undefined
}

export function SetlistReferenceShareDialog({
  open,
  onClose,
  setlist,
  siblingSetlist,
  getSong,
}: SetlistReferenceShareDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const canIncludeBoth = Boolean(siblingSetlist)
  const [includeBoth, setIncludeBoth] = useState(true)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'ok' | 'fail'>('idle')

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  useEffect(() => {
    if (open) {
      setIncludeBoth(Boolean(siblingSetlist))
      setCopyStatus('idle')
    }
  }, [open, siblingSetlist])

  const referenceText = useMemo(() => {
    const lists = setlistsForReferenceShare(
      setlist,
      siblingSetlist,
      includeBoth,
    )
    return formatSetlistsReferenceText(lists, getSong)
  }, [setlist, siblingSetlist, includeBoth, getSong])

  const hasNativeShare =
    typeof navigator !== 'undefined' && 'share' in navigator

  async function copyText() {
    try {
      await navigator.clipboard.writeText(referenceText)
      setCopyStatus('ok')
      window.setTimeout(() => setCopyStatus('idle'), 2000)
    } catch {
      setCopyStatus('fail')
      window.setTimeout(() => setCopyStatus('idle'), 2500)
    }
  }

  async function shareText() {
    try {
      await navigator.share({
        title: setlist.title,
        text: referenceText,
      })
    } catch {
      /* cancelled */
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="setlist-ref-dialog"
      aria-labelledby="setlist-ref-dialog-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <form method="dialog" className="setlist-ref-dialog__panel app-card">
        <header className="setlist-ref-dialog__head">
          <h2 id="setlist-ref-dialog-title" className="setlist-ref-dialog__title">
            Share song list
          </h2>
          <p className="setlist-ref-dialog__hint text-muted text-sm">
            Plain text for your worship group — titles and keys only, no app link.
          </p>
        </header>

        {canIncludeBoth && (
          <label className="setlist-ref-dialog__both flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={includeBoth}
              onChange={(e) => setIncludeBoth(e.target.checked)}
            />
            <span>
              Include <strong>1st</strong> and <strong>2nd</strong> service for
            this Sunday
            </span>
          </label>
        )}

        <label className="block text-sm">
          <span className="text-label text-xs">Preview</span>
          <textarea
            readOnly
            value={referenceText}
            rows={16}
            className="field-input setlist-ref-dialog__preview mt-1 w-full px-3 py-2 font-mono text-sm"
            aria-label="Setlist reference preview"
          />
        </label>

        <div className="setlist-ref-dialog__actions flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="btn-secondary px-4 py-2 text-sm"
            onClick={onClose}
          >
            Close
          </button>
          <button
            type="button"
            className="btn-secondary px-4 py-2 text-sm"
            onClick={() => void copyText()}
          >
            {copyStatus === 'ok'
              ? 'Copied'
              : copyStatus === 'fail'
                ? 'Copy failed'
                : 'Copy text'}
          </button>
          {hasNativeShare && (
            <button
              type="button"
              className="btn-primary px-4 py-2 text-sm"
              onClick={() => void shareText()}
            >
              Share…
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}