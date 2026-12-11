import { localDb } from '../../db/local'
import type { Song } from '../../types/song'
import type { SetlistSummary } from '../../types/setlist'
import type { UserPreferences } from '../../hooks/usePreferences'

const SONGS_META = 'cache:songs'
const SETLISTS_META = 'cache:setlists'
const PREFS_META = 'cache:prefs'

export async function readCachedSongs(): Promise<Song[] | null> {
  const rows = await localDb.songs.toArray()
  return rows.length > 0 ? rows : null
}

export async function writeCachedSongs(songs: Song[]): Promise<void> {
  await localDb.transaction('rw', localDb.songs, localDb.meta, async () => {
    await localDb.songs.clear()
    await localDb.songs.bulkPut(songs)
    await localDb.meta.put({
      key: SONGS_META,
      value: String(Date.now()),
    })
  })
}

export async function readCachedSetlists(): Promise<SetlistSummary[] | null> {
  const raw = await localDb.meta.get('cache:setlists:payload')
  if (!raw?.value) return null
  try {
    return JSON.parse(raw.value) as SetlistSummary[]
  } catch {
    return null
  }
}

export async function writeCachedSetlists(lists: SetlistSummary[]): Promise<void> {
  await localDb.meta.put({
    key: 'cache:setlists:payload',
    value: JSON.stringify(lists),
  })
  await localDb.meta.put({
    key: SETLISTS_META,
    value: String(Date.now()),
  })
}

export async function readCachedPrefs(): Promise<UserPreferences | null> {
  const raw = await localDb.meta.get(PREFS_META)
  if (!raw?.value) return null
  try {
    return JSON.parse(raw.value) as UserPreferences
  } catch {
    return null
  }
}

export async function writeCachedPrefs(prefs: UserPreferences): Promise<void> {
  await localDb.meta.put({
    key: PREFS_META,
    value: JSON.stringify(prefs),
  })
}