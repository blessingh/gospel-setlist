import type { Song } from '../../types/song'
import { writeCachedSongs } from './dbCache'

export type SongCatalogSnapshot = {
  songs: Song[]
  loading: boolean
  error: string | null
  /** True once this session has shown a catalog (memory or disk). */
  hydrated: boolean
}

const listeners = new Set<() => void>()

let scopeKey = ''
let state: SongCatalogSnapshot = {
  songs: [],
  loading: false,
  error: null,
  hydrated: false,
}

function emit() {
  listeners.forEach((listener) => listener())
}

function sortSongs(songs: Song[]): Song[] {
  return [...songs].sort((a, b) => {
    const ae = (a.titleEn ?? a.titleTa ?? '').toLowerCase()
    const be = (b.titleEn ?? b.titleTa ?? '').toLowerCase()
    return ae.localeCompare(be)
  })
}

export function subscribeSongCatalog(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSongCatalogSnapshot(): SongCatalogSnapshot {
  return state
}

export function getSongCatalogScopeKey(): string {
  return scopeKey
}

export function beginSongCatalogScope(cacheKey: string): void {
  if (cacheKey === scopeKey) return
  scopeKey = cacheKey
  state = {
    songs: [],
    loading: false,
    error: null,
    hydrated: false,
  }
  emit()
}

export function patchSongCatalog(
  updater: (songs: Song[]) => Song[],
  options?: { loading?: boolean; error?: string | null; persist?: boolean },
): Song[] {
  const next = sortSongs(updater(state.songs))
  state = {
    ...state,
    songs: next,
    hydrated: true,
    loading: options?.loading ?? state.loading,
    error: options?.error !== undefined ? options.error : state.error,
  }
  emit()
  if (options?.persist !== false) {
    void writeCachedSongs(next)
  }
  return next
}

export function replaceSongCatalog(
  songs: Song[],
  options?: { loading?: boolean; error?: string | null },
): void {
  const next = sortSongs(songs)
  state = {
    songs: next,
    loading: options?.loading ?? false,
    error: options?.error !== undefined ? options.error : null,
    hydrated: true,
  }
  emit()
  void writeCachedSongs(next)
}

export function setSongCatalogMeta(options: {
  loading?: boolean
  error?: string | null
}): void {
  state = {
    ...state,
    loading: options.loading ?? state.loading,
    error: options.error !== undefined ? options.error : state.error,
  }
  emit()
}

export function upsertSongInCatalog(song: Song): void {
  patchSongCatalog((prev) => {
    const index = prev.findIndex((s) => s.id === song.id)
    if (index < 0) return [...prev, song]
    const next = [...prev]
    next[index] = {
      ...song,
      isFavorite: song.isFavorite ?? next[index].isFavorite,
    }
    return next
  })
}

export function removeSongFromCatalog(songId: string): void {
  patchSongCatalog((prev) => prev.filter((s) => s.id !== songId))
}

export function removeSongsFromCatalog(songIds: string[]): void {
  if (songIds.length === 0) return
  const drop = new Set(songIds)
  patchSongCatalog((prev) => prev.filter((s) => !drop.has(s.id)))
}

export function findSongInCatalog(songId: string): Song | undefined {
  return state.songs.find((s) => s.id === songId)
}