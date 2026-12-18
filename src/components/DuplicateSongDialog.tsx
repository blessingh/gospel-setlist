import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import type { Song } from '../types/song'
import { duplicateSongLabel } from '../lib/songs/findDuplicateSong'

export interface DuplicateSongDialogProps {
  open: boolean
  existing: Song | null
  busy?: boolean
  /** Adding a new song (show “Add as new copy”). Hidden when editing. */
  allowAddCopy?: boolean
  onViewExisting: () => void
  onOverwrite: () => void
  onAddAnyway: () => void
  onCancel: () => void
}

export function DuplicateSongDialog({
  open,
  existing,
  busy,
  allowAddCopy = true,
  onViewExisting,
  onOverwrite,
  onAddAnyway,
  onCancel,
}: DuplicateSongDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      el.scrollIntoView?.({ block: 'center' })
    }
    if (!open && el.open) el.close()
  }, [open])

  const label = existing ? duplicateSongLabel(existing) : ''

  const dialog = (
    <dialog
      ref={dialogRef}
      className="duplicate-song-dialog"
      aria-labelledby="duplicate-song-title"
      onClose={onCancel}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
    >
      <div className="duplicate-song-dialog__panel app-card">
        <h2 id="duplicate-song-title" className="text-lg font-semibold">
          Song already in library
        </h2>
        <p className="text-muted mt-2 text-sm">
          A song with this title already exists
          {label ? (
            <>
              : <strong className="text-[var(--text)]">{label}</strong>
            </>
          ) : (
            '.'
          )}{' '}
          Overwrite that entry with your current chart, or cancel to keep editing.
        </p>
        {existing && (
          <p className="mt-2 text-sm">
            <Link
              to={`/songs/${existing.id}`}
              className="underline"
              onClick={onViewExisting}
            >
              Open existing song
            </Link>
          </p>
        )}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="btn-secondary text-sm"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          {allowAddCopy ? (
            <button
              type="button"
              className="btn-secondary text-sm"
              disabled={busy}
              onClick={onAddAnyway}
            >
              Add as new copy
            </button>
          ) : null}
          <button
            type="button"
            className="btn-primary text-sm"
            disabled={busy || !existing}
            onClick={onOverwrite}
          >
            Overwrite existing
          </button>
        </div>
      </div>
    </dialog>
  )

  if (typeof document === 'undefined') return dialog
  return createPortal(dialog, document.body)
}