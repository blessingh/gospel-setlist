export type SongLanguage = 'ta' | 'en' | 'both'

export interface Song {
  id: string
  titleTa?: string
  titleEn?: string
  titleTranslit?: string
  language: SongLanguage
  originalKey: string
  timeSignature: string
  chordproContent: string
  tags?: string[]
  isFavorite?: boolean
}

export type SongLibraryTab = 'all' | 'favorites'

export interface SongFilters {
  query: string
  language: SongLanguage | 'all'
  key: string | 'all'
}