import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChordSheetView } from './ChordSheetView'
import {
  SongEditorToolbar,
  type SongEditorImportPayload,
} from './SongEditorToolbar'
import {
  chartTextToStoredContent,
  chordproContentToChartText,
  parseChordStyleFromContent,
} from '../lib/chords/chartText'
import { SONG_CATALOG_KEYS } from '../lib/chords/keys'
import { resolveImportChartKey } from '../lib/chords/resolveImportChartKey'
import {
  detectChordSymbolKey,
  transposeChartBetweenKeys,
} from '../lib/chords/transposeChartContent'
import {
  normalizeChartPasteFromClipboard,
  normalizePastedChartText,
  pastedChartNeedsNormalize,
} from '../lib/chords/pasteChartNormalize'
import { ensureChartSectionRules } from '../lib/chords/sectionLabels'
import { DuplicateSongDialog } from './DuplicateSongDialog'
import type { SongInput } from '../lib/songs/catalog'
import {
  duplicateSongLabel,
  findDuplicateSong,
} from '../lib/songs/findDuplicateSong'
import type { Song, SongLanguage } from '../types/song'

interface SongEditorFormProps {
  initial?: Song
  catalog?: Song[]
  submitLabel: string
  onSubmit: (input: SongInput) => void | Promise<void>
  /** Replace the duplicate library entry instead of creating another song. */
  onOverwriteExisting?: (existingId: string, input: SongInput) => void | Promise<void>
  onCancelTo: string
}

function friendlySaveErrorMessage(message: string): string {
  if (message.includes('row-level security')) {
    return 'You do not have permission to save songs for this church. Ask an admin to grant you leader or admin access for this organization.'
  }
  if (message.includes('Sign in to add songs')) {
    return 'Sign in with your worship team account to save songs.'
  }
  if (
    message.includes('duplicate key') ||
    message.includes('gs_songs_org_slug_idx')
  ) {
    return 'Could not save — try again or use “Add as new copy” if a duplicate title was detected.'
  }
  return message
}

const defaultChartText = `INTRO
E
பலமாக ரூபிக்கப்பட்ட தேவ

E       A       B
ஆராதனை செய்கிறோம்`

export function SongEditorForm({
  initial,
  catalog = [],
  submitLabel,
  onSubmit,
  onOverwriteExisting,
  onCancelTo,
}: SongEditorFormProps) {
  const [duplicateOpen, setDuplicateOpen] = useState(false)
  const [duplicateMatch, setDuplicateMatch] = useState<Song | null>(null)
  const [pendingInput, setPendingInput] = useState<SongInput | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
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
  const [chordStyle, setChordStyle] = useState<'number' | 'symbol'>(() =>
    initial?.chordproContent
      ? parseChordStyleFromContent(initial.chordproContent)
      : 'symbol',
  )
  const [chartText, setChartText] = useState(() => {
    const converted = chordproContentToChartText(initial?.chordproContent ?? '')
    return converted.trim() ? converted : defaultChartText
  })

  const storedChart = useMemo(
    () =>
      chartTextToStoredContent(ensureChartSectionRules(chartText), {
        key,
        chordStyle: chordStyle === 'symbol' ? 'symbol' : 'number',
      }),
    [chartText, chordStyle, key],
  )

  const previewStoredChart = useMemo(
    () =>
      chordSymbolsKey === key
        ? storedChart
        : transposeChartBetweenKeys(storedChart, chordSymbolsKey, key),
    [storedChart, chordSymbolsKey, key],
  )

  function handleOriginalKeyChange(nextKey: string) {
    if (key === nextKey) return
    const fromKey = chordSymbolsKey
    if (chartText.trim()) {
      setChartText((prev) => {
        const wrapped = chartTextToStoredContent(prev, {
          key: fromKey,
          chordStyle: chordStyle === 'symbol' ? 'symbol' : 'number',
        })
        const transposed = transposeChartBetweenKeys(wrapped, fromKey, nextKey)
        return chordproContentToChartText(transposed)
      })
    }
    setSymbolsKeyManual(false)
    setChordSymbolsKey(nextKey)
    setKey(nextKey)
  }

  function applyImport(payload: SongEditorImportPayload) {
    if (payload.titleTa) setTitleTa(payload.titleTa)
    if (payload.titleEn) setTitleEn(payload.titleEn)
    if (payload.titleTa && payload.titleEn) setLanguage('ta')
    const rawChart = normalizePastedChartText(payload.rawChart)
    const importKey = resolveImportChartKey(rawChart, payload.key ?? key)
    setSymbolsKeyManual(false)
    setKey(importKey)
    setChordSymbolsKey(importKey)
    setChordStyle(payload.chordStyle)
    setChartText(rawChart)
  }

  function handleChartPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const plain = e.clipboardData.getData('text/plain')
    const html = e.clipboardData.getData('text/html')
    const normalized = normalizeChartPasteFromClipboard(plain, html)
    const plainCr = plain.replace(/\r\n/g, '\n')
    if (normalized === plainCr && !pastedChartNeedsNormalize(plainCr)) {
      return
    }
    e.preventDefault()
    const el = e.currentTarget
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    const next = chartText.slice(0, start) + normalized + chartText.slice(end)
    setChartText(next)
    const cursor = start + normalized.length
    requestAnimationFrame(() => {
      el.setSelectionRange(cursor, cursor)
    })
  }

  function buildSongInput(): SongInput | null {
    if (!titleTa.trim() && !titleEn.trim()) return null
    const lang =
      language ||
      (titleTa.trim() && titleEn.trim() ? 'both' : titleTa.trim() ? 'ta' : 'en')
    const chordproToSave =
      chordSymbolsKey === key
        ? storedChart
        : transposeChartBetweenKeys(storedChart, chordSymbolsKey, key)
    return {
      titleTa: titleTa.trim() || undefined,
      titleEn: titleEn.trim() || undefined,
      titleTranslit: titleEn.trim() || undefined,
      language: lang as SongLanguage,
      originalKey: key,
      timeSignature,
      chordproContent: chordproToSave,
      tags: initial?.tags,
    }
  }

  async function submitInput(input: SongInput) {
    setSaveError(null)
    setSaving(true)
    try {
      await onSubmit(input)
      setPendingInput(null)
      setDuplicateMatch(null)
      setDuplicateOpen(false)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not save song'
      setSaveError(friendlySaveErrorMessage(message))
    } finally {
      setSaving(false)
    }
  }

  async function submitOverwrite(existingId: string, input: SongInput) {
    if (!onOverwriteExisting) return
    setSaveError(null)
    setSaving(true)
    try {
      await onOverwriteExisting(existingId, input)
      setPendingInput(null)
      setDuplicateMatch(null)
      setDuplicateOpen(false)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not save song'
      setSaveError(friendlySaveErrorMessage(message))
    } finally {
      setSaving(false)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaveError(null)
    const input = buildSongInput()
    if (!input) {
      setSaveError('Add at least a Tamil or English title.')
      return
    }

    const existing = findDuplicateSong(catalog, input, initial?.id)
    if (existing) {
      setSaveError(null)
      setDuplicateNotice(
        `“${duplicateSongLabel(existing)}” is already in the library. Use the dialog to overwrite, add a copy, or cancel.`,
      )
      setPendingInput(input)
      setDuplicateMatch(existing)
      setDuplicateOpen(true)
      return
    }
    setDuplicateNotice(null)
    await submitInput(input)
  }

  return (
    <div className="space-y-4">
      <form
        className="song-editor-form app-card"
        onSubmit={(e) => void handleSave(e)}
      >
        {saveError ? (
          <p className="banner banner--error text-sm" role="alert">
            {saveError}
          </p>
        ) : null}
        {duplicateNotice && duplicateOpen ? (
          <p className="banner banner--info text-sm" role="status">
            {duplicateNotice}
          </p>
        ) : null}
        <div className="song-editor-titles">
          <label className="song-editor-inline-field">
            <span className="song-editor-inline-field__label">Tamil</span>
            <input
              value={titleTa}
              onChange={(e) => setTitleTa(e.target.value)}
              className="field-input song-editor-inline-field__input"
            />
          </label>
          <label className="song-editor-inline-field">
            <span className="song-editor-inline-field__label">English</span>
            <input
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="Translit or English"
              className="field-input song-editor-inline-field__input"
            />
          </label>
        </div>

        <div className="song-editor-meta">
          <label className="song-editor-meta__item">
            <span className="sr-only">Language</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SongLanguage)}
              className="field-input song-editor-meta__select"
              aria-label="Language"
            >
              <option value="ta">Tamil</option>
              <option value="en">English</option>
              <option value="both">Bilingual</option>
            </select>
          </label>
          <label className="song-editor-meta__item">
            <span className="sr-only">Original key</span>
            <select
              id="song-original-key"
              value={key}
              onChange={(e) => handleOriginalKeyChange(e.target.value)}
              className="field-input song-editor-meta__select song-editor-meta__select--key"
              aria-label="Original key"
            >
              {SONG_CATALOG_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label className="song-editor-meta__item song-editor-meta__item--time">
            <span className="sr-only">Time signature</span>
            <input
              value={timeSignature}
              onChange={(e) => setTimeSignature(e.target.value)}
              className="field-input song-editor-meta__select song-editor-meta__input--time"
              placeholder="4/4"
              aria-label="Time signature"
            />
          </label>
          <label className="song-editor-meta__item song-editor-meta__item--notation">
            <span className="sr-only">Chord notation</span>
            <select
              value={chordStyle}
              onChange={(e) =>
                setChordStyle(e.target.value as 'number' | 'symbol')
              }
              className="field-input song-editor-meta__select"
              aria-label="Chord notation"
            >
              <option value="symbol">Letters</option>
              <option value="number">Nashville</option>
            </select>
          </label>
        </div>

        {(chordSymbolsKey !== key || symbolsKeyManual) && (
          <label className="song-editor-symbols-key banner banner--info text-sm">
            <span className="text-label shrink-0 text-xs">Chords in</span>
            <select
              value={chordSymbolsKey}
              onChange={(e) => {
                setSymbolsKeyManual(true)
                setChordSymbolsKey(e.target.value)
              }}
              className="field-input font-mono text-sm font-semibold"
              aria-label="Key chord letters are written in"
            >
              {SONG_CATALOG_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
        )}

        <SongEditorToolbar
          onImport={applyImport}
          searchQuery={titleEn || titleTa}
        />

        <label className="song-editor-chart">
          <span className="song-editor-chart__label">Chart</span>
          <textarea
            value={chartText}
            onChange={(e) => setChartText(e.target.value)}
            onPaste={handleChartPaste}
            rows={12}
            placeholder={`VERSE\nE    A\nLyric line…`}
            className="field-input song-chart-textarea song-editor-chart__textarea"
          />
        </label>

        <div className="song-editor-form__actions">
          <Link to={onCancelTo} className="btn-secondary text-sm">
            Cancel
          </Link>
          <button type="submit" className="btn-primary text-sm" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>

      <ChordSheetView
        chordproContent={previewStoredChart}
        originalKey={key}
        symbolKey={key}
        userKey={key}
        notation={chordStyle === 'symbol' ? 'letter' : 'number'}
      />

      <DuplicateSongDialog
        open={duplicateOpen}
        existing={duplicateMatch}
        allowAddCopy={!initial}
        onCancel={() => {
          setDuplicateOpen(false)
          setDuplicateNotice(null)
          setPendingInput(null)
        }}
        onViewExisting={() => setDuplicateOpen(false)}
        busy={saving}
        onOverwrite={() => {
          if (!pendingInput || !duplicateMatch || !onOverwriteExisting) return
          void submitOverwrite(duplicateMatch.id, pendingInput)
        }}
        onAddAnyway={() => {
          if (pendingInput) void submitInput(pendingInput)
        }}
      />
    </div>
  )
}