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
  removeSetlistFromCatalog,
  subscribeSetlistCatalog,
  updateSetlistInCatalog,
  upsertSetlistInCatalog,
  withSetlistCatalogMutation,
} from '../lib/cache/setlistCatalogMemory'
import { useAuth } from '../lib/auth/AuthProvider'
import { isSongEditorRoute } from '../lib/routes/isSongEditorRoute'
import { canManageOrgCatalog, isViewer } from '../lib/auth/roles'
import { useUserOrganizations } from './useUserOrganizations'
import type {
  CreateSetlistInput,
  UpdateSetlistInput,
} from '../lib/setlists/types'
import type { SetlistSongSection } from '../lib/setlists/sections'
import type { SetlistScope } from '../types/setlist'
import {
  addSongToSetlistInDb,
  reorderSetlistSongsInDb,
  createSetlistInDb,
  createSundayPairInDb,
  deleteSetlistInDb,
  setSetlistFavoriteInDb,
  updateSetlistDetailsInDb,
  updateSetlistShareInDb,
  updateSetlistSongNoteInDb,
  updateSetlistSongSectionInDb,
  updateSetlistSongTeamKeyInDb,
  combineSetlistSongsAsMedleyInDb,
  splitSetlistMedleyInDb,
} from '../lib/supabase/setlistsApi'

export function useSetlists() {
  const { user, supabaseReady, loading: authLoading } = useAuth()
  const { memberships, activeOrgId } = useUserOrganizations()
  const activeMembership = memberships.find((m) => m.id === activeOrgId)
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
      if (isSongEditorRoute()) return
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
    async (
      setlistId: string,
      songId: string,
      section: SetlistSongSection = 'worship',
    ) => {
      const existing = findSetlistInCatalog(setlistId)
      if (existing?.songIds.includes(songId)) {
        throw new Error('Song is already on this setlist')
      }

      const snapshotBefore = existing?.songIds ?? []

      patchSetlistCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== setlistId) return s
          const songIds = [...s.songIds, songId]
          return {
            ...s,
            songIds,
            songCount: songIds.length,
            songNotes: { ...s.songNotes, [songId]: s.songNotes[songId] ?? '' },
            songSections: {
              ...s.songSections,
              [songId]: section,
            },
          }
        }),
      )

      if (!supabaseReady || !user || user.isDemo) return

      try {
        await addSongToSetlistInDb(setlistId, songId, user.id, section)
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
      if (!user || user.isDemo) {
        const list = findSetlistInCatalog(id) ?? setlists.find((s) => s.id === id)
        return list?.scope === 'personal'
      }
      if (isViewer(user)) return false
      if (canManageOrgCatalog(user, activeMembership)) return true
      return user.role === 'musician' && isUserOwned(id)
    },
    [activeMembership, isUserOwned, setlists, user],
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
      const existing = findSetlistInCatalog(setlistId)
      const previous = existing?.songIds ?? []
      const songSectionsForDb: Record<string, SetlistSongSection> = {}
      for (const id of orderedSongIds) {
        songSectionsForDb[id] =
          existing?.songSections[id] ?? ('worship' as SetlistSongSection)
      }

      patchSetlistCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== setlistId) return s
          const songNotes: Record<string, string> = {}
          const songSections: Record<string, SetlistSongSection> = {}
          const songTeamKeys: Record<string, string> = {}
          const songMedleyIds: Record<string, string> = {}
          for (const id of orderedSongIds) {
            songNotes[id] = s.songNotes[id] ?? ''
            songSections[id] = songSectionsForDb[id]!
            if (s.songTeamKeys[id]) songTeamKeys[id] = s.songTeamKeys[id]
            if (s.songMedleyIds[id]) songMedleyIds[id] = s.songMedleyIds[id]
          }
          return {
            ...s,
            songIds: orderedSongIds,
            songCount: orderedSongIds.length,
            songNotes,
            songSections,
            songTeamKeys,
            songMedleyIds,
          }
        }),
      )

      if (!supabaseReady || !user || user.isDemo) return

      await withSetlistCatalogMutation(async () => {
        try {
          await reorderSetlistSongsInDb(
            setlistId,
            orderedSongIds,
            user.id,
            songSectionsForDb,
          )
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
      })
    },
    [supabaseReady, user],
  )

  const removeSongFromSetlist = useCallback(
    async (setlistId: string, songId: string) => {
      const existing = findSetlistInCatalog(setlistId)
      const previous = existing?.songIds ?? []
      if (!previous.includes(songId)) return
      await reorderSetlist(
        setlistId,
        previous.filter((id) => id !== songId),
      )
    },
    [reorderSetlist],
  )

  const deleteSetlist = useCallback(
    async (setlistId: string) => {
      if (!canEditSetlist(setlistId)) {
        throw new Error('You cannot delete this setlist')
      }
      const snapshot = findSetlistInCatalog(setlistId)
      removeSetlistFromCatalog(setlistId)
      if (!supabaseReady || !user || user.isDemo) return
      try {
        await deleteSetlistInDb(setlistId)
      } catch (e) {
        if (snapshot) upsertSetlistInCatalog(snapshot)
        throw e
      }
    },
    [canEditSetlist, supabaseReady, user],
  )

  const updateSetlistSongSection = useCallback(
    async (
      setlistId: string,
      songId: string,
      section: SetlistSongSection,
    ) => {
      if (!canEditSetlist(setlistId)) {
        throw new Error('You cannot edit this setlist')
      }
      const previous = findSetlistInCatalog(setlistId)
      if (previous) {
        updateSetlistInCatalog(setlistId, {
          songSections: { ...previous.songSections, [songId]: section },
        })
      }
      if (!supabaseReady || !user || user.isDemo) return
      await withSetlistCatalogMutation(async () => {
        try {
          const saved = await updateSetlistSongSectionInDb(
            setlistId,
            songId,
            section,
            user.id,
          )
          if (previous) {
            updateSetlistInCatalog(setlistId, {
              songSections: {
                ...previous.songSections,
                [songId]: saved,
              },
            })
          }
        } catch (e) {
          if (previous) {
            updateSetlistInCatalog(setlistId, {
              songSections: previous.songSections,
            })
          }
          throw e
        }
      })
    },
    [canEditSetlist, supabaseReady, user],
  )

  const updateSetlistSongNote = useCallback(
    async (setlistId: string, songId: string, note: string) => {
      if (!canEditSetlist(setlistId)) {
        throw new Error('You cannot edit this setlist')
      }
      const previous = findSetlistInCatalog(setlistId)
      const trimmed = note.trim()
      if (previous) {
        updateSetlistInCatalog(setlistId, {
          songNotes: { ...previous.songNotes, [songId]: trimmed },
        })
      }
      if (!supabaseReady || !user || user.isDemo) return
      try {
        const updated = await updateSetlistSongNoteInDb(
          setlistId,
          songId,
          trimmed || null,
          user.id,
        )
        upsertSetlistInCatalog({
          ...updated,
          isFavorite: previous?.isFavorite ?? updated.isFavorite,
        })
      } catch (e) {
        if (previous) upsertSetlistInCatalog(previous)
        throw e
      }
    },
    [canEditSetlist, supabaseReady, user],
  )

  const updateSetlistSongTeamKey = useCallback(
    async (setlistId: string, songId: string, teamKey: string) => {
      if (!canEditSetlist(setlistId)) {
        throw new Error('You cannot edit this setlist')
      }
      const previous = findSetlistInCatalog(setlistId)
      const trimmed = teamKey.trim()
      if (previous) {
        const songTeamKeys = { ...previous.songTeamKeys }
        if (trimmed) songTeamKeys[songId] = trimmed
        else delete songTeamKeys[songId]
        updateSetlistInCatalog(setlistId, { songTeamKeys })
      }
      if (!supabaseReady || !user || user.isDemo) return
      try {
        const updated = await updateSetlistSongTeamKeyInDb(
          setlistId,
          songId,
          trimmed || null,
          user.id,
        )
        upsertSetlistInCatalog({
          ...updated,
          isFavorite: previous?.isFavorite ?? updated.isFavorite,
        })
      } catch (e) {
        if (previous) upsertSetlistInCatalog(previous)
        throw e
      }
    },
    [canEditSetlist, supabaseReady, user],
  )

  const combineSetlistMedley = useCallback(
    async (setlistId: string, songIds: string[]) => {
      if (!canEditSetlist(setlistId)) {
        throw new Error('You cannot edit this setlist')
      }
      const medleyId = crypto.randomUUID()
      const previous = findSetlistInCatalog(setlistId)
      patchSetlistCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== setlistId) return s
          const songMedleyIds = { ...s.songMedleyIds }
          for (const id of songIds) songMedleyIds[id] = medleyId
          return { ...s, songMedleyIds }
        }),
      )
      if (!supabaseReady || !user || user.isDemo) return
      try {
        const updated = await combineSetlistSongsAsMedleyInDb(
          setlistId,
          songIds,
          user.id,
        )
        upsertSetlistInCatalog(updated)
      } catch (e) {
        if (previous) upsertSetlistInCatalog(previous)
        throw e
      }
    },
    [canEditSetlist, supabaseReady, user],
  )

  const splitSetlistMedley = useCallback(
    async (setlistId: string, songIds: string[]) => {
      if (!canEditSetlist(setlistId)) {
        throw new Error('You cannot edit this setlist')
      }
      const previous = findSetlistInCatalog(setlistId)
      patchSetlistCatalog((prev) =>
        prev.map((s) => {
          if (s.id !== setlistId) return s
          const songMedleyIds = { ...s.songMedleyIds }
          for (const id of songIds) delete songMedleyIds[id]
          return { ...s, songMedleyIds }
        }),
      )
      if (!supabaseReady || !user || user.isDemo) return
      try {
        const updated = await splitSetlistMedleyInDb(
          setlistId,
          songIds,
          user.id,
        )
        upsertSetlistInCatalog(updated)
      } catch (e) {
        if (previous) upsertSetlistInCatalog(previous)
        throw e
      }
    },
    [canEditSetlist, supabaseReady, user],
  )

  const updateSetlist = useCallback(
    async (setlistId: string, input: UpdateSetlistInput) => {
      if (!canEditSetlist(setlistId)) {
        throw new Error('You cannot edit this setlist')
      }
      const previous = findSetlistInCatalog(setlistId)
      if (previous) {
        updateSetlistInCatalog(setlistId, {
          title: input.title ?? previous.title,
          serviceDate:
            input.serviceDate !== undefined
              ? input.serviceDate
              : previous.serviceDate,
          notes:
            input.notes !== undefined
              ? input.notes ?? undefined
              : previous.notes,
        })
      }
      if (!supabaseReady || !user || user.isDemo) return
      try {
        const updated = await updateSetlistDetailsInDb(
          setlistId,
          user.id,
          input,
        )
        upsertSetlistInCatalog({
          ...updated,
          isFavorite: previous?.isFavorite ?? updated.isFavorite,
        })
      } catch (e) {
        if (previous) upsertSetlistInCatalog(previous)
        throw e
      }
    },
    [canEditSetlist, supabaseReady, user],
  )

  return {
    setlists,
    loading,
    error,
    createOne,
    createSundayPair,
    setShareEnabled,
    addSongToSetlist,
    removeSongFromSetlist,
    deleteSetlist,
    updateSetlist,
    updateSetlistSongNote,
    updateSetlistSongSection,
    updateSetlistSongTeamKey,
    reorderSetlist,
    combineSetlistMedley,
    splitSetlistMedley,
    toggleSetlistFavorite,
    isUserOwned,
    canEditSetlist,
    refresh: revalidate,
  }
}