import { useEffect, useState } from 'react'
import { SETLIST_DETAILS_PANEL_ID } from '../lib/setlistA11y'
import type { UpdateSetlistInput } from '../lib/setlists/types'
import type { SetlistSummary } from '../types/setlist'

type SetlistDetailsEditorProps = {
  setlist: SetlistSummary
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (input: UpdateSetlistInput) => Promise<void>
}

export function SetlistDetailsEditor({
  setlist,
  open,
  onOpenChange,
  onSave,
}: SetlistDetailsEditorProps) {
  const [title, setTitle] = useState(setlist.title)
  const [serviceDate, setServiceDate] = useState(setlist.serviceDate ?? '')
  const [notes, setNotes] = useState(setlist.notes ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setTitle(setlist.title)
      setServiceDate(setlist.serviceDate ?? '')
      setNotes(setlist.notes ?? '')
      setError(null)
    }
  }, [open, setlist.notes, setlist.serviceDate, setlist.title])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setError('Title is required')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSave({
        title: trimmed,
        serviceDate: serviceDate || null,
        notes: notes.trim() || null,
      })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <form
      id={SETLIST_DETAILS_PANEL_ID}
      className="setlist-details-editor space-y-3 border-t border-[var(--border)] pt-3"
      onSubmit={(e) => void handleSubmit(e)}
      role="region"
      aria-label="Edit setlist details"
    >
      <p className="text-label text-xs font-semibold uppercase tracking-wide">
        Setlist details
      </p>
      <label className="block text-sm">
        <span className="text-label text-xs">Name</span>
        <input
          className="field-input mt-1 w-full px-3 py-2"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />
      </label>
      <label className="block text-sm">
        <span className="text-label text-xs">Service date</span>
        <input
          type="date"
          className="field-input mt-1 w-full px-3 py-2"
          value={serviceDate}
          onChange={(e) => setServiceDate(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        <span className="text-label text-xs">
          Notes <span className="text-muted font-normal">(optional)</span>
        </span>
        <textarea
          className="field-input mt-1 min-h-[4.5rem] w-full px-3 py-2"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Internal notes for your team"
          rows={2}
        />
      </label>
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="btn-primary px-4 py-2 text-sm"
          disabled={busy}
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          className="btn-secondary px-4 py-2 text-sm"
          disabled={busy}
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}