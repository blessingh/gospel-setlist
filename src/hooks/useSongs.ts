import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  writeLocalSongFavoriteIds,
} from '../lib/cache/songFavoritesLocal'
import {
  findSongInCatalog,
  getSongCatalogSnapshot,
  patchSongCatalog,
  removeSongFromCatalog,
  removeSongsFromCatalog,
  subscribeSongCatalog,
  upsertSongInCatalog,
} from '../lib/cache/songCatalogMemory'
import {
  invalidateSongCatalogLoad,
  loadSongCatalog,
  songCatalogCacheKey,
} from '../lib/cache/loadSongCatalog'
import { invalidateSetlistCatalogLoad } from '../lib/cache/loadSetlistCatalog'
import { useAuth } from '../lib/auth/AuthProvider'
import {
  getDemoSong,
  type SongInput,
} from '../lib/songs/catalog'
import {
  deleteSongFromDb,
  deleteSongsFromDb,
  insertSong,
  setSongFavoriteInDb,
  updateSongInDb,
} from '../lib/supabase/songsApi'
import type { Song } from '../types/song'

/** Songs loaded from a public share link (charts for Stage / song pages). */
let sharedSongCatalog: Map<string, Song> | null = null

export function setSharedSongCatalog(songs: Song[] | null) {
  sharedSongCatalog = songs
    ? new Map(songs.map((s) => [s.id, s]))
    : null
}

export function useSongs() {
  const { user, supabaseReady, loading: authLoading } = useAuth()
  const snapshot = useSyncExternalStore(
    subscribeSongCatalog,
    getSongCatalogSnapshot,
    getSongCatalogSnapshot,
  )

  const cacheKey = useMemo(
    () => songCatalogCacheKey(supabaseReady, user),
    [supabaseReady, user],
  )

  useEffect(() => {
    if (authLoading) return
    void loadSongCatalog({ cacheKey, supabaseReady, user })
  }, [authLoading, cacheKey, supabaseReady, user])

  useEffect(() => {
    function onOrgChanged() {
      invalidateSongCatalogLoad()
      void loadSongCatalog({
        cacheKey,
        supabaseReady,
        user,
        force: true,
      })
    }
    window.addEventListener('gs:org-changed', onOrgChanged)
    return () => window.removeEventListener('gs:org-changed', onOrgChanged)
  }, [cacheKey, supabaseReady, user])

  const refresh = useCallback(() => {
    invalidateSongCatalogLoad()
    void loadSongCatalog({
      cacheKey,
      supabaseReady,
      user,
      force: true,
    })
  }, [cacheKey, supabaseReady, user])

  const resolveSong = useCallback(
    (id: string): Song | undefined => {
      return (
        sharedSongCatalog?.get(id) ??
        findSongInCatalog(id) ??
        snapshot.songs.find((s) => s.id === id)
      )
    },
    [snapshot.songs],
  )

  const getSong = useCallback(
    (id: string): Song | undefined => resolveSong(id),
    [resolveSong],
  )

  const offlineGetSong = useCallback(
    (id: string): Song | undefined => {
      return resolveSong(id) ?? getDemoSong(id)
    },
    [resolveSong],
  )

  const addSong = useCallback(
    async (input: SongInput) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to add songs')
      }
      const song = await insertSong(input)
      upsertSongInCatalog({ ...song, isFavorite: false })
      return song
    },
    [supabaseReady, user],
  )

  const editSong = useCallback(
    async (id: string, input: SongInput) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to edit songs')
      }
      const existing = findSongInCatalog(id)
      const song = await updateSongInDb(id, input)
      upsertSongInCatalog({
        ...song,
        isFavorite: existing?.isFavorite ?? song.isFavorite,
      })
      return song
    },
    [supabaseReady, user],
  )

  const toggleSongFavorite = useCallback(
    async (songId: string, favorite: boolean) => {
      patchSongCatalog(
        (prev) =>
          prev.map((s) =>
            s.id === songId ? { ...s, isFavorite: favorite } : s,
          ),
        { persist: !supabaseReady || !user || user.isDemo },
      )

      if (!supabaseReady || !user || user.isDemo) {
        const ids = new Set(
          getSongCatalogSnapshot()
            .songs.filter((s) => s.isFavorite)
            .map((s) => s.id),
        )
        writeLocalSongFavoriteIds(ids)
        return
      }

      try {
        await setSongFavoriteInDb(songId, user.id, favorite)
      } catch (e) {
        patchSongCatalog((prev) =>
          prev.map((s) =>
            s.id === songId ? { ...s, isFavorite: !favorite } : s,
          ),
        )
        throw e
      }
    },
    [supabaseReady, user],
  )

  const removeSong = useCallback(
    async (id: string) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to remove songs')
      }
      await deleteSongFromDb(id)
      removeSongFromCatalog(id)
      invalidateSetlistCatalogLoad()
      return true
    },
    [supabaseReady, user],
  )

  const removeSongs = useCallback(
    async (ids: string[]) => {
      if (!supabaseReady || !user || user.isDemo) {
        throw new Error('Sign in to remove songs')
      }
      const unique = [...new Set(ids)]
      const { removed, failed } = await deleteSongsFromDb(unique)
      if (removed.length > 0) {
        removeSongsFromCatalog(removed)
        invalidateSetlistCatalogLoad()
      }
      return { removed, failed }
    },
    [supabaseReady, user],
  )

  return {
    songs: snapshot.songs,
    loading: authLoading || snapshot.loading,
    error: snapshot.error,
    getSong: supabaseReady && user && !user.isDemo ? getSong : offlineGetSong,
    addSong,
    editSong,
    removeSong,
    removeSongs,
    toggleSongFavorite,
    refresh,
  }
}