import { useEffect, useRef, useState } from 'react'
import { fetchYoutubeImport } from '../lib/import/fetchYoutubeImport'
import { parseYoutubeVideoId } from '../lib/import/parseYoutubeVideoId'
import type { SongEditorImportPayload } from './SongEditorToolbar'

interface SongImportYoutubeDialogProps {
  open: boolean
  onClose: () => void
  onImport: (payload: SongEditorImportPayload) => void
}

export function SongImportYoutubeDialog({
  open,
  onClose,
  onImport,
}: SongImportYoutubeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const el = dialogRef.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  useEffect(() => {
    if (open) {
      setError(null)
      setNotice(null)
    }
  }, [open])

  async function handleImport(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed || !parseYoutubeVideoId(trimmed)) {
      setError('Paste a valid YouTube watch, youtu.be, or shorts link.')
      return
    }
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const result = await fetchYoutubeImport(trimmed)
      if (result.hints.length) {
        setNotice(result.hints.join(' · '))
      }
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
      aria-labelledby="song-import-youtube-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <form method="dialog" className="song-import-url-dialog__panel app-card">
        <h2 id="song-import-youtube-title" className="text-lg font-semibold">
          Import from YouTube
        </h2>
        <p className="text-muted mt-1 text-sm">
          Paste a worship video link. We pull the <strong className="font-semibold text-[var(--text)]">title</strong> and{' '}
          <strong className="font-semibold text-[var(--text)]">captions</strong> into
          the editor. If the description includes a supported chord page (Tamil
          Christian Songs, Worship Together, etc.), we import the chart from
          there too.
        </p>

        <label className="mt-4 block text-sm">
          <span className="text-label text-xs">YouTube URL</span>
          <input
            type="url"
            className="field-input mt-1 w-full px-3 py-2 text-sm"
            placeholder="https://www.youtube.com/watch?v=… or youtu.be/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={busy}
            autoFocus
          />
        </label>

        {notice ? (
          <p className="text-muted mt-2 text-sm" role="status">
            {notice}
          </p>
        ) : null}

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