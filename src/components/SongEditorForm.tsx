import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChordSheetView } from './ChordSheetView'
import {
  SongEditorToolbar,
  type SongEditorImportPayload,
} from './SongEditorToolbar'
import { SONG_CATALOG_KEYS } from '../lib/chords/keys'
import {
  detectChordSymbolKey,
  transposeChartBetweenKeys,
  transposeTwoLineRaw,
} from '../lib/chords/transposeChartContent'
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
  const [chordSymbolsKey, setChordSymbolsKey] = useState(() => {
    const content = initial?.chordproContent ?? ''
    const catalogKey = initial?.originalKey ?? 'C'
    if (!content) return catalogKey
    return detectChordSymbolKey(content, catalogKey)
  })
  const [symbolsKeyManual, setSymbolsKeyManual] = useState(
    () =>
      Boolean(
        initial?.chordproContent &&
          detectChordSymbolKey(
            initial.chordproContent,
            initial.originalKey ?? 'C',
          ) !== (initial.originalKey ?? 'C'),
      ),
  )

  useEffect(() => {
    if (symbolsKeyManual) return
    setChordSymbolsKey(key)
  }, [key, symbolsKeyManual])
  const [timeSignature, setTimeSignature] = useState(
    initial?.timeSignature ?? '4/4',
  )
  const [mode, setMode] = useState<EditorMode>(
    initial?.chordproContent ? 'chordpro' : 'twoline',
  )
  const [raw, setRaw] = useState(
    initial?.chordproContent ? '' : defaultRaw,
  )
  const [chordStyle, setChordStyle] = useState<'number' | 'symbol'>(() => {
    if (initial?.chordproContent?.match(/\{chord_style:\s*symbol\}/i)) {
      return 'symbol'
    }
    return 'number'
  })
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

  const previewChordpro = useMemo(
    () =>
      chordSymbolsKey === key
        ? chordpro
        : transposeChartBetweenKeys(chordpro, chordSymbolsKey, key),
    [chordpro, chordSymbolsKey, key],
  )

  function handleOriginalKeyChange(nextKey: string) {
    if (key === nextKey) return
    const fromKey = chordSymbolsKey
    if (mode === 'chordpro' && chordproDirect.trim()) {
      setChordproDirect((prev) =>
        transposeChartBetweenKeys(prev, fromKey, nextKey),
      )
    } else if (mode === 'twoline' && raw.trim()) {
      setRaw((prev) => transposeTwoLineRaw(prev, fromKey, nextKey))
    }
    setSymbolsKeyManual(false)
    setChordSymbolsKey(nextKey)
    setKey(nextKey)
  }

  function applyImport(payload: SongEditorImportPayload) {
    if (payload.titleTa) setTitleTa(payload.titleTa)
    if (payload.titleEn) setTitleEn(payload.titleEn)
    if (payload.titleTa && payload.titleEn) setLanguage('ta')
    const importKey = payload.key ?? key
    setSymbolsKeyManual(false)
    setKey(importKey)
    setChordSymbolsKey(importKey)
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
    const chordproToSave =
      chordSymbolsKey === key
        ? chordpro
        : transposeChartBetweenKeys(chordpro, chordSymbolsKey, key)
    onSubmit({
      titleTa: titleTa.trim() || undefined,
      titleEn: titleEn.trim() || undefined,
      titleTranslit: titleEn.trim() || undefined,
      language: lang as SongLanguage,
      originalKey: key,
      timeSignature,
      chordproContent: chordproToSave,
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
        <fieldset className="song-editor-chart-meta rounded-lg border border-[var(--border)] p-3">
          <legend className="text-label px-1 text-xs font-semibold uppercase tracking-wide">
            Chart settings
          </legend>
          {chordSymbolsKey !== key && (
            <p className="text-muted mb-3 text-xs leading-relaxed">
              Chord letters look like they belong in{' '}
              <strong className="font-mono text-[var(--text)]">{chordSymbolsKey}</strong>
              , but original key is{' '}
              <strong className="font-mono text-[var(--text)]">{key}</strong>.
              Adjust <span className="font-medium">Chord letters written in</span>{' '}
              if needed, then save to sync.
            </p>
          )}
          <div className="mt-1 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              <span className="text-label text-xs">Original key</span>
              <select
                id="song-original-key"
                value={key}
                onChange={(e) => handleOriginalKeyChange(e.target.value)}
                className="field-input song-editor-original-key mt-1 w-full px-3 py-2 font-mono font-semibold"
                aria-describedby="song-original-key-hint"
              >
                {SONG_CATALOG_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <span
                id="song-original-key-hint"
                className="text-muted mt-1 block text-xs leading-relaxed"
              >
                Target key for this song (setlists, transpose).
              </span>
            </label>
            <label className="block text-sm">
              <span className="text-label text-xs">Chord letters written in</span>
              <select
                value={chordSymbolsKey}
                onChange={(e) => {
                  setSymbolsKeyManual(true)
                  setChordSymbolsKey(e.target.value)
                }}
                className="field-input mt-1 w-full px-3 py-2 font-mono font-semibold"
              >
                {SONG_CATALOG_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <span className="text-muted mt-1 block text-xs leading-relaxed">
                Key the chord symbols on the chart were written for (e.g. F if
                you still see F, C, Bb after setting original key to E).
              </span>
            </label>
            <label className="block text-sm">
              <span className="text-label text-xs">Time signature</span>
              <input
                value={timeSignature}
                onChange={(e) => setTimeSignature(e.target.value)}
                className="field-input mt-1 w-full px-3 py-2"
                placeholder="4/4"
              />
            </label>
          </div>
        </fieldset>

        <SongEditorToolbar
          onImport={applyImport}
          searchQuery={titleEn || titleTa}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="setlist-key-badge" title="Original chart key">
            {key}
          </span>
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
              placeholder={`VERSE 1\n[F#m]  [D]  …\n\nCHORUS\n[A]  [Bm]  …\n\nOr: {start_of_chorus: Chorus}`}
              className="field-input mt-1 w-full px-3 py-2 font-mono text-sm"
            />
            <p className="text-muted mt-1.5 text-xs leading-relaxed">
              Put <strong className="font-semibold text-[var(--text)]">VERSE 1</strong>,{' '}
              <strong className="font-semibold text-[var(--text)]">CHORUS</strong>,{' '}
              <strong className="font-semibold text-[var(--text)]">BRIDGE</strong> on their own
              line for labeled headings on the chord sheet (not only blank lines).
            </p>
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
        chordproContent={previewChordpro}
        originalKey={key}
        symbolKey={key}
        userKey={key}
        notation={chordStyle === 'symbol' ? 'letter' : 'number'}
      />
    </div>
  )
}