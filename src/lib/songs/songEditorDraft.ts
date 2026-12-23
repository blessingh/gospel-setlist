import type { SongLanguage } from '../../types/song'

export interface SongEditorDraft {
  titleTa: string
  titleEn: string
  language: SongLanguage
  key: string
  chordSymbolsKey: string
  symbolsKeyManual: boolean
  timeSignature: string
  chordStyle: 'number' | 'symbol'
  chartText: string
  savedAt: number
}

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export function songEditorDraftStorageKey(scope: string): string {
  return `gs:song-editor-draft:${scope}`
}

export function readSongEditorDraft(scope: string): SongEditorDraft | null {
  try {
    const raw = sessionStorage.getItem(songEditorDraftStorageKey(scope))
    if (!raw) return null
    const parsed = JSON.parse(raw) as SongEditorDraft
    if (!parsed.savedAt || Date.now() - parsed.savedAt > MAX_AGE_MS) {
      sessionStorage.removeItem(songEditorDraftStorageKey(scope))
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function writeSongEditorDraft(scope: string, draft: SongEditorDraft): void {
  try {
    sessionStorage.setItem(
      songEditorDraftStorageKey(scope),
      JSON.stringify({ ...draft, savedAt: Date.now() }),
    )
  } catch {
    /* quota / private mode */
  }
}

export function clearSongEditorDraft(scope: string): void {
  try {
    sessionStorage.removeItem(songEditorDraftStorageKey(scope))
  } catch {
    /* ignore */
  }
}