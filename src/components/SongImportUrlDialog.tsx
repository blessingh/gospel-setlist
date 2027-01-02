import { useEffect, useRef, useState } from 'react'
import { fetchChordUrlImport } from '../lib/import/fetchChordUrlImport'
import type { SongEditorImportPayload } from './SongEditorToolbar'

interface SongImportUrlDialogProps {
  open: boolean
  onClose: () => void
  onImport: (payload: SongEditorImportPayload) => void
}

export function SongImportUrlDialog({
  open,
  onClose,
  onImport,
}: SongImportUrlDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  useEffect(() => {
    if (open) {
      setError(null)
    }
  }, [open])

  async function handleImport(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) return
    setBusy(true)
    setError(null)
    try {
      const result = await fetchChordUrlImport(trimmed)
      onImport({
        titleEn: result.titleEn,
        titleTa: result.titleTa,
        key: result.key,
        rawChart: result.rawChart,
        chordStyle: result.chordStyle,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="song-import-url-dialog"
      aria-labelledby="song-import-url-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <form method="dialog" className="song-import-url-dialog__panel app-card">
        <h2 id="song-import-url-title" className="text-lg font-semibold">
          Import from chord page URL
        </h2>
        <p className="text-muted mt-1 text-sm">
          Paste a chord page link from{' '}
          <strong className="font-semibold text-[var(--text)]">
            tamilchristiansongs.in
          </strong>
          ,{' '}
          <strong className="font-semibold text-[var(--text)]">
            thegodsmusic.com
          </strong>
          , or{' '}
          <strong className="font-semibold text-[var(--text)]">
            worshipalldays.com
          </strong>
          , or{' '}
          <strong className="font-semibold text-[var(--text)]">
            worshiptogether.com
          </strong>
          , or{' '}
          <strong className="font-semibold text-[var(--text)]">
            chordsforchrist.com
          </strong>
          . We fetch chords and line them up in the editor for you to review
          before saving.
        </p>

        <label className="mt-4 block text-sm">
          <span className="text-label text-xs">Page URL</span>
          <input
            type="url"
            className="field-input mt-1 w-full px-3 py-2 text-sm"
            placeholder="https://worshiptogether.com/songs/… or /chords/… URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={busy}
            autoFocus
          />
        </label>

        {error ? (
          <p className="mt-2 text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="btn-secondary px-4 py-2 text-sm"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary px-4 py-2 text-sm"
            disabled={busy || !url.trim()}
            onClick={(ev) => void handleImport(ev)}
          >
            {busy ? 'Fetching…' : 'Import into editor'}
          </button>
        </div>
      </form>
    </dialog>
  )
}