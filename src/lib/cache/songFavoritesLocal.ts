const STORAGE_KEY = 'gs-song-favorites'

export function readLocalSongFavoriteIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const ids = JSON.parse(raw) as string[]
    return new Set(Array.isArray(ids) ? ids : [])
  } catch {
    return new Set()
  }
}

export function writeLocalSongFavoriteIds(ids: Iterable<string>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]))
}