import type { SetlistSummary } from '../../types/setlist'
import { writeCachedSetlists } from './dbCache'

export type SetlistCatalogSnapshot = {
  setlists: SetlistSummary[]
  loading: boolean
  error: string | null
  hydrated: boolean
}

const listeners = new Set<() => void>()

let scopeKey = ''
let catalogMutations = 0

let state: SetlistCatalogSnapshot = {
  setlists: [],
  loading: false,
  error: null,
  hydrated: false,
}

function emit() {
  listeners.forEach((listener) => listener())
}

function sortSetlists(lists: SetlistSummary[]): SetlistSummary[] {
  return [...lists].sort((a, b) => {
    const ad = a.serviceDate ?? '9999-12-31'
    const bd = b.serviceDate ?? '9999-12-31'
    if (ad !== bd) return ad.localeCompare(bd)
    return a.title.localeCompare(b.title)
  })
}

function persistUserIdFromScope(): string | undefined {
  if (scopeKey.startsWith('cloud:')) return scopeKey.slice('cloud:'.length)
  return undefined
}

export function subscribeSetlistCatalog(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSetlistCatalogSnapshot(): SetlistCatalogSnapshot {
  return state
}

export function getSetlistCatalogScopeKey(): string {
  return scopeKey
}

export function hasSetlistCatalogMutations(): boolean {
  return catalogMutations > 0
}

export function beginSetlistCatalogMutation(): void {
  catalogMutations += 1
}

export function endSetlistCatalogMutation(): void {
  catalogMutations = Math.max(0, catalogMutations - 1)
}

export async function withSetlistCatalogMutation<T>(
  fn: () => Promise<T>,
): Promise<T> {
  beginSetlistCatalogMutation()
  try {
    return await fn()
  } finally {
    endSetlistCatalogMutation()
  }
}

export function beginSetlistCatalogScope(cacheKey: string): void {
  if (cacheKey === scopeKey) return
  scopeKey = cacheKey
  state = {
    setlists: [],
    loading: false,
    error: null,
    hydrated: false,
  }
  emit()
}

export function patchSetlistCatalog(
  updater: (lists: SetlistSummary[]) => SetlistSummary[],
  options?: { loading?: boolean; error?: string | null; persist?: boolean },
): SetlistSummary[] {
  const next = sortSetlists(updater(state.setlists))
  state = {
    ...state,
    setlists: next,
    hydrated: true,
    loading: options?.loading ?? state.loading,
    error: options?.error !== undefined ? options.error : state.error,
  }
  emit()
  if (options?.persist !== false) {
    const userId = persistUserIdFromScope()
    if (userId) void writeCachedSetlists(next, userId)
  }
  return next
}

export function replaceSetlistCatalog(
  setlists: SetlistSummary[],
  options?: { loading?: boolean; error?: string | null },
): void {
  const next = sortSetlists(setlists)
  state = {
    setlists: next,
    loading: options?.loading ?? false,
    error: options?.error !== undefined ? options.error : null,
    hydrated: true,
  }
  emit()
  const userId = persistUserIdFromScope()
  if (userId) void writeCachedSetlists(next, userId)
}

export function setSetlistCatalogMeta(options: {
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

export function upsertSetlistInCatalog(setlist: SetlistSummary): void {
  patchSetlistCatalog((prev) => {
    const index = prev.findIndex((s) => s.id === setlist.id)
    if (index < 0) return [...prev, setlist]
    const next = [...prev]
    next[index] = setlist
    return next
  })
}

export function updateSetlistInCatalog(
  setlistId: string,
  patch: Partial<SetlistSummary>,
): void {
  patchSetlistCatalog((prev) =>
    prev.map((s) => (s.id === setlistId ? { ...s, ...patch } : s)),
  )
}

export function findSetlistInCatalog(id: string): SetlistSummary | undefined {
  return state.setlists.find((s) => s.id === id)
}

export function removeSetlistFromCatalog(setlistId: string): void {
  patchSetlistCatalog((prev) => prev.filter((s) => s.id !== setlistId))
}