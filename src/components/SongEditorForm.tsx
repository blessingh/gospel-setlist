import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChordSheetView } from './ChordSheetView'
import {
  SongEditorToolbar,
  type SongEditorImportPayload,
} from './SongEditorToolbar'
import { SONG_CATALOG_KEYS } from '../lib/chords/keys'
import { twoLineToChordPro } from '../lib/chords/twoLineToChordPro'
import type { SongInput } from '../lib/songs/catalog'
import type { Song, SongLanguage } from '../types/song'

type EditorMode = 'twoline' | 'chordpro'

interface SongEditorFormProps {
  initial?: Song
  submitLabel: string
  onSubmit: (input: SongInput) => void
  onCancelTo: string
}

const defaultRaw = `INTRO
1
பலமாக ரூபிக்கப்பட்ட தேவ

1       4       5
ஆராதனை செய்கிறோம்`

export function SongEditorForm({
  initial,
  submitLabel,
  onSubmit,
  onCancelTo,
}: SongEditorFormProps) {
  const [titleTa, setTitleTa] = useState(initial?.titleTa ?? '')
  const [titleEn, setTitleEn] = useState(initial?.titleEn ?? '')
  const [language, setLanguage] = useState<SongLanguage>(
    initial?.language ?? 'ta',
  )
  const [key, setKey] = useState(initial?.originalKey ?? 'C')
  const [timeSignature, setTimeSignature] = useState(
    initial?.timeSignature ?? '4/4',
  )
  const [mode, setMode] = useState<EditorMode>(
    initial?.chordproContent ? 'chordpro' : 'twoline',
  )
  const [raw, setRaw] = useState(
    initial?.chordproContent ? '' : defaultRaw,
  )
  const [chordStyle, setChordStyle] = useState<'number' | 'symbol'>('number')
  const [chordproDirect, setChordproDirect] = useState(
    initial?.chordproContent ?? '',
  )

  const chordpro = useMemo(() => {
    if (mode === 'chordpro' && chordproDirect.trim()) {
      return chordproDirect
    }
    return twoLineToChordPro(raw, {
      key,
      chordStyle: chordStyle === 'symbol' ? 'symbol' : 'number',
    })
  }, [chordproDirect, chordStyle, key, mode, raw])

  function applyImport(payload: SongEditorImportPayload) {
    if (payload.titleTa) setTitleTa(payload.titleTa)
    if (payload.titleEn) setTitleEn(payload.titleEn)
    if (payload.titleTa && payload.titleEn) setLanguage('ta')
    if (payload.key) setKey(payload.key)
    setChordStyle(payload.chordStyle)
    setMode('twoline')
    setRaw(payload.rawChart)
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!titleTa.trim() && !titleEn.trim()) return
    const lang =
      language ||
      (titleTa.trim() && titleEn.trim() ? 'both' : titleTa.trim() ? 'ta' : 'en')
    onSubmit({
      titleTa: titleTa.trim() || undefined,
      titleEn: titleEn.trim() || undefined,
      titleTranslit: titleEn.trim() || undefined,
      language: lang as SongLanguage,
      originalKey: key,
      timeSignature,
      chordproContent: chordpro,
      tags: initial?.tags,
    })
  }

  return (
    <div className="space-y-4">
      <form
        className="song-editor-form app-card space-y-3 p-5"
        onSubmit={handleSave}
      >
        <label className="block text-sm">
          <span className="text-label text-xs">Tamil title</span>
          <input
            value={titleTa}
            onChange={(e) => setTitleTa(e.target.value)}
            className="field-input mt-1 w-full px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-label text-xs">
            English title / transliteration
          </span>
          <input
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="e.g. Devan Anbu"
            className="field-input mt-1 w-full px-3 py-2"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm">
            <span className="text-label text-xs">Language</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SongLanguage)}
              className="field-input mt-1 w-full px-3 py-2"
            >
              <option value="ta">Tamil</option>
              <option value="en">English</option>
              <option value="both">Both</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-label text-xs">Key</span>
            <select
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="field-input mt-1 w-full px-3 py-2"
            >
              {SONG_CATALOG_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-label text-xs">Time</span>
            <input
              value={timeSignature}
              onChange={(e) => setTimeSignature(e.target.value)}
              className="field-input mt-1 w-full px-3 py-2"
            />
          </label>
        </div>

        <SongEditorToolbar
          onImport={applyImport}
          searchQuery={titleEn || titleTa}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="key-badge">Key: {key}</span>
          <div className="flex flex-1 flex-wrap gap-2 text-sm">
          <button
            type="button"
            className={`tab-chip ${mode === 'twoline' ? 'tab-chip--active' : ''}`}
            onClick={() => setMode('twoline')}
          >
            Two-line paste
          </button>
          <button
            type="button"
            className={`tab-chip ${mode === 'chordpro' ? 'tab-chip--active' : ''}`}
            onClick={() => {
              setMode('chordpro')
              if (!chordproDirect) setChordproDirect(chordpro)
            }}
          >
            ChordPro
          </button>
          </div>
        </div>

        {mode === 'twoline' ? (
          <label className="block text-sm">
            <span className="text-label text-xs">Chords & lyrics</span>
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={14}
              placeholder={`VERSE 1\nG    C    G\nAmazing grace how sweet the sound\n\nOr Tamil + numbers:\n1       4       1\nபலமாக ரூபிக்கப்பட்ட தேவ`}
              className="field-input song-chart-textarea mt-1 w-full px-3 py-2 font-mono text-sm"
            />
          </label>
        ) : (
          <label className="block text-sm">
            <span className="text-label text-xs">ChordPro content</span>
            <textarea
              value={chordproDirect}
              onChange={(e) => setChordproDirect(e.target.value)}
              rows={12}
              className="field-input mt-1 w-full px-3 py-2 font-mono text-sm"
            />
          </label>
        )}

        <div className="flex justify-end gap-2">
          <Link to={onCancelTo} className="btn-secondary px-4 py-2 text-sm">
            Cancel
          </Link>
          <button type="submit" className="btn-primary px-4 py-2 text-sm">
            {submitLabel}
          </button>
        </div>
      </form>

      <ChordSheetView
        chordproContent={chordpro}
        originalKey={key}
        userKey={key}
        notation={chordStyle === 'symbol' ? 'letter' : 'number'}
      />
    </div>
  )
}