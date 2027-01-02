import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { extractChartFromImage } from '../lib/ocr/extractChartFromImage'
import { SongImportUrlDialog } from './SongImportUrlDialog'
import { SongImportYoutubeDialog } from './SongImportYoutubeDialog'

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
  const [urlImportOpen, setUrlImportOpen] = useState(false)
  const [youtubeImportOpen, setYoutubeImportOpen] = useState(false)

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
    <div className="song-editor-toolbar">
      <div className="song-editor-toolbar__chips">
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
          className="song-action-chip"
          onClick={() => setUrlImportOpen(true)}
        >
          <span className="song-action-chip__icon" aria-hidden>
            🔗
          </span>
          Import URL
        </button>
        <button
          type="button"
          className="song-action-chip"
          onClick={() => setYoutubeImportOpen(true)}
        >
          <span className="song-action-chip__icon" aria-hidden>
            ▶
          </span>
          Import YouTube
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
          className="song-editor-toolbar__preview"
        />
      )}
      {error && (
        <p className="song-editor-toolbar__error text-sm">{error}</p>
      )}
      <SongImportUrlDialog
        open={urlImportOpen}
        onClose={() => setUrlImportOpen(false)}
        onImport={onImport}
      />
      <SongImportYoutubeDialog
        open={youtubeImportOpen}
        onClose={() => setYoutubeImportOpen(false)}
        onImport={onImport}
      />
    </div>
  )
}