import type { AuthUser } from '../auth/AuthProvider'
import { isAppAdmin } from '../auth/roles'
import { demoCatalogSongs } from '../songs/catalog'
import {
  fetchSongsFromDb,
  seedSongsIfEmpty,
} from '../supabase/songsApi'
import { readCachedSongs } from './dbCache'
import {
  beginSongCatalogScope,
  getSongCatalogSnapshot,
  replaceSongCatalog,
  setSongCatalogMeta,
} from './songCatalogMemory'
import {
  readLocalSongFavoriteIds,
} from './songFavoritesLocal'

export function songCatalogCacheKey(
  supabaseReady: boolean,
  user: AuthUser | null,
): string {
  if (!user) return 'guest'
  if (!supabaseReady || user.isDemo) return 'local'
  return `cloud:${user.id}`
}

let inFlight: { key: string; promise: Promise<void> } | null = null

export function invalidateSongCatalogLoad(): void {
  inFlight = null
}

export async function loadSongCatalog(options: {
  cacheKey: string
  supabaseReady: boolean
  user: AuthUser | null
  force?: boolean
}): Promise<void> {
  const { cacheKey, user, force = false } = options

  beginSongCatalogScope(cacheKey)

  if (cacheKey === 'guest') {
    inFlight = null
    replaceSongCatalog([], { loading: false, error: null })
    return
  }

  if (cacheKey === 'local') {
    inFlight = null
    const favorites = readLocalSongFavoriteIds()
    const cached = await readCachedSongs()
    const base = cached?.length ? cached : demoCatalogSongs()
    const songs = base.map((s) => ({
      ...s,
      isFavorite: favorites.has(s.id),
    }))
    replaceSongCatalog(songs, { loading: false, error: null })
    return
  }

  if (!user) {
    inFlight = null
    replaceSongCatalog([], { loading: false, error: null })
    return
  }

  if (!force && inFlight?.key === cacheKey) {
    return inFlight.promise
  }

  let resolve!: () => void
  const promise = new Promise<void>((resolveFn) => {
    resolve = resolveFn
  })
  inFlight = { key: cacheKey, promise }

  void (async () => {
    try {
      const snapshot = getSongCatalogSnapshot()
      const hasWarmCatalog = snapshot.hydrated && snapshot.songs.length > 0

      if (!hasWarmCatalog) {
        setSongCatalogMeta({ loading: true, error: null })
        const cached = await readCachedSongs()
        if (cached?.length) {
          replaceSongCatalog(cached, { loading: true, error: null })
        }
      }

      if (isAppAdmin(user)) {
        await seedSongsIfEmpty()
      }
      const fresh = await fetchSongsFromDb(user.id)
      replaceSongCatalog(fresh, { loading: false, error: null })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to load songs'
      const fallback = await readCachedSongs()
      if (fallback?.length) {
        replaceSongCatalog(fallback, { loading: false, error: message })
      } else {
        setSongCatalogMeta({ loading: false, error: message })
      }
    } finally {
      resolve()
      if (inFlight?.promise === promise) inFlight = null
    }
  })()

  return promise
}