import type { AuthUser } from '../auth/AuthProvider'
import { sampleSetlists } from '../../data/sampleSetlists'
import { isAppAdmin } from '../auth/roles'
import {
  fetchSetlistsFromDb,
  seedSetlistsIfEmpty,
} from '../supabase/setlistsApi'
import { readCachedSetlists } from './dbCache'
import {
  getSetlistCatalogSnapshot,
  beginSetlistCatalogScope,
  hasSetlistCatalogMutations,
  replaceSetlistCatalog,
  setSetlistCatalogMeta,
} from './setlistCatalogMemory'

export function setlistCatalogCacheKey(
  supabaseReady: boolean,
  user: AuthUser | null,
): string {
  if (!user) return 'guest'
  if (!supabaseReady || user.isDemo) return 'local'
  return `cloud:${user.id}`
}

let inFlight: { key: string; promise: Promise<void> } | null = null

export function invalidateSetlistCatalogLoad(): void {
  inFlight = null
}

export async function loadSetlistCatalog(options: {
  cacheKey: string
  supabaseReady: boolean
  user: AuthUser | null
  force?: boolean
}): Promise<void> {
  const { cacheKey, user, force = false } = options

  beginSetlistCatalogScope(cacheKey)

  if (cacheKey === 'guest') {
    inFlight = null
    replaceSetlistCatalog([], { loading: false, error: null })
    return
  }

  if (cacheKey === 'local') {
    inFlight = null
    replaceSetlistCatalog(sampleSetlists, { loading: false, error: null })
    return
  }

  if (!user) {
    inFlight = null
    replaceSetlistCatalog([], { loading: false, error: null })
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
      const snapshot = getSetlistCatalogSnapshot()
      const hasWarmCatalog =
        snapshot.hydrated && snapshot.setlists.length > 0

      if (!hasWarmCatalog) {
        setSetlistCatalogMeta({ loading: true, error: null })
        const cached = await readCachedSetlists(user.id)
        if (cached?.length) {
          replaceSetlistCatalog(cached, { loading: true, error: null })
        }
      }

      if (isAppAdmin(user)) {
        const { seedSongsIfEmpty } = await import('../supabase/songsApi')
        await seedSongsIfEmpty()
      }
      await seedSetlistsIfEmpty(user.id)

      if (force && hasSetlistCatalogMutations()) {
        setSetlistCatalogMeta({ loading: false })
        return
      }

      const fresh = await fetchSetlistsFromDb(user.id)
      replaceSetlistCatalog(fresh, { loading: false, error: null })
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Failed to load setlists'
      const fallback = await readCachedSetlists(user.id)
      if (fallback?.length) {
        replaceSetlistCatalog(fallback, { loading: false, error: message })
      } else {
        setSetlistCatalogMeta({ loading: false, error: message })
      }
    } finally {
      resolve()
      if (inFlight?.promise === promise) inFlight = null
    }
  })()

  return promise
}