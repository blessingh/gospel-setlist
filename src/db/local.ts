import Dexie, { type EntityTable } from 'dexie'
import { PROJECT_SLUG } from '../lib/branding'
import type { Song } from '../types/song'

export interface CachedSetlist {
  id: string
  title: string
  songIds: string[]
  updatedAt: number
}

class GospelSetlistDb extends Dexie {
  songs!: EntityTable<Song, 'id'>
  setlists!: EntityTable<CachedSetlist, 'id'>
  meta!: EntityTable<{ key: string; value: string }, 'key'>

  constructor() {
    super(PROJECT_SLUG)
    this.version(1).stores({
      songs: 'id, titleEn, titleTa, originalKey, language',
      setlists: 'id, updatedAt',
      meta: 'key',
    })
  }
}

export const localDb = new GospelSetlistDb()