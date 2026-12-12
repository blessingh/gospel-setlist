import { storageKey } from '../branding'

const STORAGE_KEY = storageKey('song-view-keys')

type SongViewKeyMap = Record<string, string>

function readMap(): SongViewKeyMap {
  if (typeof localStorage === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as SongViewKeyMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeMap(map: SongViewKeyMap): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota / private mode */
  }
}

const listeners = new Set<() => void>()

function notify(): void {
  for (const fn of listeners) fn()
}

export function subscribeSongViewKeys(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange)
  return () => listeners.delete(onStoreChange)
}

export function getStoredSongViewKey(songId: string): string | null {
  const key = readMap()[songId]
  return key?.trim() ? key.trim() : null
}

export function setStoredSongViewKey(songId: string, viewKey: string): void {
  const trimmed = viewKey.trim()
  if (!trimmed) return
  const map = readMap()
  map[songId] = trimmed
  writeMap(map)
  notify()
}