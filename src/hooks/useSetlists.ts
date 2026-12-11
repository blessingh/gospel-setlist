import { useCallback, useEffect, useState } from 'react'
import { sampleSetlists } from '../data/sampleSetlists'
import { readCachedSetlists, writeCachedSetlists } from '../lib/cache/dbCache'
import { useAuth } from '../lib/auth/AuthProvider'
import { isAdmin } from '../lib/auth/roles'
import type { CreateSetlistInput } from '../lib/setlists/types'
import type { SetlistScope, SetlistSummary } from '../types/setlist'
import {
  addSongToSetlistInDb,
  reorderSetlistSongsInDb,
  createSetlistInDb,
  createSundayPairInDb,
  fetchSetlistsFromDb,
  seedSetlistsIfEmpty,
  setSetlistFavoriteInDb,
  updateSetlistShareInDb,
} from '../lib/supabase/setlistsApi'

export function useSetlists() {
  const { user, supabaseReady, loading: authLoading } = useAuth()
  const [setlists, setSetlists] = useState<SetlistSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const reload = useCallback(async () => {
    if (authLoading) return

    if (!user) {
      setSetlists([])
      setLoading(false)
      setError(null)
      return
    }

    if (!supabaseReady || user.isDemo) {
      setSetlists(sampleSetlists)
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const cached = await readCachedSetlists()
      if (cached?.length) {
        setSetlists(cached)
      }

      if (isAdmin(user)) {
        await seedSongsIfEmptyGuard()
      }
      await seedSetlistsIfEmpty(user.id)

      const fresh = await fetchSetlistsFromDb(user.id)
      setSetlists(fresh)
      await writeCachedSetlists(fresh)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to load setlists'
      setError(message)
      const cached = await readCachedSetlists()
      if (cached?.length) {
        setSetlists(cached)
      }
    } finally {
      setLoading(false)
    }
  }, [authLoading, supabaseReady, user])

  useEffect(() => {
    void reload()
  }, [reload, version])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  const createOne = useCallback(
    async (input: CreateSetlistInput) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to create setlists')
      }
      const list = await createSetlistInDb(input, user.id)
      refresh()
      return list
    },
    [refresh, supabaseReady, user],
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
      refresh()
      return lists
    },
    [refresh, supabaseReady, user],
  )

  const setShareEnabled = useCallback(
    async (id: string, enabled: boolean) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to update sharing')
      }
      const updated = await updateSetlistShareInDb(id, enabled)
      refresh()
      return updated
    },
    [refresh, supabaseReady, user],
  )

  const isUserOwned = useCallback(
    (id: string) => {
      const list = setlists.find((s) => s.id === id)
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
      if (setlists.find((s) => s.id === setlistId)?.songIds.includes(songId)) {
        throw new Error('Song is already on this setlist')
      }

      if (!supabaseReady || !user || user.isDemo) {
        setSetlists((prev) =>
          prev.map((s) => {
            if (s.id !== setlistId) return s
            const songIds = [...s.songIds, songId]
            return { ...s, songIds, songCount: songIds.length }
          }),
        )
        return
      }

      await addSongToSetlistInDb(setlistId, songId, user.id)
      refresh()
    },
    [refresh, setlists, supabaseReady, user],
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
      setSetlists((prev) => {
        const next = prev.map((s) =>
          s.id === setlistId ? { ...s, isFavorite: favorite } : s,
        )
        if (!supabaseReady || !user || user.isDemo) {
          void writeCachedSetlists(next)
        }
        return next
      })

      if (!supabaseReady || !user || user.isDemo) return

      try {
        await setSetlistFavoriteInDb(setlistId, user.id, favorite)
        const fresh = await fetchSetlistsFromDb(user.id)
        setSetlists(fresh)
        await writeCachedSetlists(fresh)
      } catch (e) {
        setSetlists((prev) =>
          prev.map((s) =>
            s.id === setlistId ? { ...s, isFavorite: !favorite } : s,
          ),
        )
        throw e
      }
    },
    [supabaseReady, user],
  )

  const reorderSetlist = useCallback(
    async (setlistId: string, orderedSongIds: string[]) => {
      if (!supabaseReady || !user || user.isDemo) {
        setSetlists((prev) =>
          prev.map((s) => {
            if (s.id !== setlistId) return s
            return {
              ...s,
              songIds: orderedSongIds,
              songCount: orderedSongIds.length,
            }
          }),
        )
        return
      }

      await reorderSetlistSongsInDb(setlistId, orderedSongIds, user.id)
      refresh()
    },
    [refresh, supabaseReady, user],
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
    refresh,
  }
}

async function seedSongsIfEmptyGuard() {
  const { seedSongsIfEmpty } = await import('../lib/supabase/songsApi')
  await seedSongsIfEmpty()
}