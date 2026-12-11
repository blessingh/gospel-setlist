import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  invalidateSetlistCatalogLoad,
  loadSetlistCatalog,
  setlistCatalogCacheKey,
} from '../lib/cache/loadSetlistCatalog'
import {
  findSetlistInCatalog,
  getSetlistCatalogSnapshot,
  patchSetlistCatalog,
  subscribeSetlistCatalog,
  updateSetlistInCatalog,
  upsertSetlistInCatalog,
} from '../lib/cache/setlistCatalogMemory'
import { useAuth } from '../lib/auth/AuthProvider'
import { isAdmin } from '../lib/auth/roles'
import type { CreateSetlistInput } from '../lib/setlists/types'
import type { SetlistScope } from '../types/setlist'
import {
  addSongToSetlistInDb,
  reorderSetlistSongsInDb,
  createSetlistInDb,
  createSundayPairInDb,
  setSetlistFavoriteInDb,
  updateSetlistShareInDb,
} from '../lib/supabase/setlistsApi'

export function useSetlists() {
  const { user, supabaseReady, loading: authLoading } = useAuth()
  const snapshot = useSyncExternalStore(
    subscribeSetlistCatalog,
    getSetlistCatalogSnapshot,
    getSetlistCatalogSnapshot,
  )

  const cacheKey = useMemo(
    () => setlistCatalogCacheKey(supabaseReady, user),
    [supabaseReady, user],
  )

  useEffect(() => {
    if (authLoading) return
    void loadSetlistCatalog({ cacheKey, supabaseReady, user })
  }, [authLoading, cacheKey, supabaseReady, user])

  useEffect(() => {
    function onOrgChanged() {
      invalidateSetlistCatalogLoad()
      void loadSetlistCatalog({
        cacheKey,
        supabaseReady,
        user,
        force: true,
      })
    }
    window.addEventListener('gs:org-changed', onOrgChanged)
    return () => window.removeEventListener('gs:org-changed', onOrgChanged)
  }, [cacheKey, supabaseReady, user])

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState !== 'visible' || authLoading) return
      void loadSetlistCatalog({
        cacheKey,
        supabaseReady,
        user,
        force: true,
      })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [authLoading, cacheKey, supabaseReady, user])

  const revalidate = useCallback(() => {
    invalidateSetlistCatalogLoad()
    void loadSetlistCatalog({
      cacheKey,
      supabaseReady,
      user,
      force: true,
    })
  }, [cacheKey, supabaseReady, user])

  const setlists = snapshot.setlists
  const loading = snapshot.loading && !snapshot.hydrated
  const error = snapshot.error

  const createOne = useCallback(
    async (input: CreateSetlistInput) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to create setlists')
      }
      const list = await createSetlistInDb(input, user.id)
      upsertSetlistInCatalog(list)
      return list
    },
    [supabaseReady, user],
  )

  const createSundayPair = useCallback(
    async (
      serviceDate: string,
      scope: SetlistScope = 'shared',
      organizationId?: string,
    ) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to create setlists')
      }
      const lists = await createSundayPairInDb(
        serviceDate,
        user.id,
        scope,
        organizationId,
      )
      for (const list of lists) {
        upsertSetlistInCatalog(list)
      }
      return lists
    },
    [supabaseReady, user],
  )

  const setShareEnabled = useCallback(
    async (id: string, enabled: boolean) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to update sharing')
      }
      const updated = await updateSetlistShareInDb(id, enabled)
      upsertSetlistInCatalog(updated)
      return updated
    },
    [supabaseReady, user],
  )

  const isUserOwned = useCallback(
    (id: string) => {
      const list = findSetlistInCatalog(id) ?? setlists.find((s) => s.id === id)
      if (!list) return false
      if (!supabaseReady || !user || user.isDemo) {
        return list.scope === 'personal'
      }
      return list.ownerUserId === user.id
    },
    [setlists, supabaseReady, user],
  )

  const addSongToSetlist = useCallback(
    async (setlistId: string, songId: string) => {
      const existing = findSetlistInCatalog(setlistId)
      if (existing?.songIds.includes(songId)) {
        throw new Error('Song is already on this setlist')
      }

      const snapshotBefore = existing?.songIds ?? []

      patchSetlistCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== setlistId) return s
          const songIds = [...s.songIds, songId]
          return { ...s, songIds, songCount: songIds.length }
        }),
      )

      if (!supabaseReady || !user || user.isDemo) return

      try {
        await addSongToSetlistInDb(setlistId, songId, user.id)
      } catch (e) {
        patchSetlistCatalog((prev) =>
          prev.map((s) => {
            if (s.id !== setlistId) return s
            return {
              ...s,
              songIds: snapshotBefore,
              songCount: snapshotBefore.length,
            }
          }),
        )
        throw e
      }
    },
    [supabaseReady, user],
  )

  const canEditSetlist = useCallback(
    (id: string) => {
      if (isAdmin(user)) return true
      return isUserOwned(id)
    },
    [isUserOwned, user],
  )

  const toggleSetlistFavorite = useCallback(
    async (setlistId: string, favorite: boolean) => {
      patchSetlistCatalog((prev) =>
        prev.map((s) =>
          s.id === setlistId ? { ...s, isFavorite: favorite } : s,
        ),
      )

      if (!supabaseReady || !user || user.isDemo) return

      try {
        await setSetlistFavoriteInDb(setlistId, user.id, favorite)
      } catch (e) {
        updateSetlistInCatalog(setlistId, { isFavorite: !favorite })
        throw e
      }
    },
    [supabaseReady, user],
  )

  const reorderSetlist = useCallback(
    async (setlistId: string, orderedSongIds: string[]) => {
      const previous =
        findSetlistInCatalog(setlistId)?.songIds ?? []

      patchSetlistCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== setlistId) return s
          return {
            ...s,
            songIds: orderedSongIds,
            songCount: orderedSongIds.length,
          }
        }),
      )

      if (!supabaseReady || !user || user.isDemo) return

      try {
        await reorderSetlistSongsInDb(setlistId, orderedSongIds, user.id)
      } catch (e) {
        patchSetlistCatalog((prev) =>
          prev.map((s) => {
            if (s.id !== setlistId) return s
            return {
              ...s,
              songIds: previous,
              songCount: previous.length,
            }
          }),
        )
        throw e
      }
    },
    [supabaseReady, user],
  )

  return {
    setlists,
    loading,
    error,
    createOne,
    createSundayPair,
    setShareEnabled,
    addSongToSetlist,
    reorderSetlist,
    toggleSetlistFavorite,
    isUserOwned,
    canEditSetlist,
    refresh: revalidate,
  }
}