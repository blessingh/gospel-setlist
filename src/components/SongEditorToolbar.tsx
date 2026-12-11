import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { extractChartFromImage } from '../lib/ocr/extractChartFromImage'

export interface SongEditorImportPayload {
  titleTa?: string
  titleEn?: string
  key?: string
  rawChart: string
  chordStyle: 'number' | 'symbol'
}

interface SongEditorToolbarProps {
  onImport: (payload: SongEditorImportPayload) => void
  searchQuery?: string
}

export function SongEditorToolbar({ onImport, searchQuery }: SongEditorToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    setScanning(true)
    setProgress(0)
    setPreview(URL.createObjectURL(file))
    try {
      const result = await extractChartFromImage(file, setProgress)
      onImport({
        titleTa: result.titleTa,
        titleEn: result.titleEn,
        key: result.key,
        rawChart: result.rawChart,
        chordStyle: result.chordStyle,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read image')
    } finally {
      setScanning(false)
    }
  }

  function openSearch() {
    const q = (searchQuery ?? 'worship song chords').trim()
    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(q + ' chords lyrics')}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <div className="song-editor-toolbar space-y-3">
      <div className="flex flex-wrap gap-2">
        <Link to="/songs" className="song-action-chip">
          <span className="song-action-chip__icon" aria-hidden>
            📚
          </span>
          From library
        </Link>
        <button
          type="button"
          className="song-action-chip"
          onClick={openSearch}
        >
          <span className="song-action-chip__icon" aria-hidden>
            🌐
          </span>
          Search web
        </button>
        <button
          type="button"
          className="song-action-chip song-action-chip--primary"
          disabled={scanning}
          onClick={() => inputRef.current?.click()}
        >
          <span className="song-action-chip__icon" aria-hidden>
            🖼
          </span>
          {scanning ? `Reading… ${Math.round(progress * 100)}%` : 'Import image'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
            e.target.value = ''
          }}
        />
      </div>
      {preview && !scanning && (
        <img
          src={preview}
          alt="Imported chart reference"
          className="max-h-32 rounded-lg border border-[var(--border)] object-contain"
        />
      )}
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
      <p className="text-muted text-xs leading-relaxed">
        Works with projector slides and phone photos: Tamil or English lyrics with
        letter or number chords on the line above. Tamil and English titles on the
        slide fill both title fields when present. Key is taken from{' '}
        <code className="text-xs">Key:</code> or the first chord (e.g. A, F#m).
      </p>
    </div>
  )
}