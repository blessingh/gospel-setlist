import { sampleSongs } from '../../data/sampleSongs'
import type { Song, SongLanguage } from '../../types/song'

export interface SongInput {
  titleTa?: string
  titleEn?: string
  titleTranslit?: string
  language: SongLanguage
  originalKey: string
  timeSignature?: string
  tags?: string[]
  chordproContent: string
}

function randomSlugSuffix(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 6)
  }
  return Math.random().toString(36).slice(2, 8)
}

function latinSlugPart(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
}

export function slugifySongId(title: string, titleFallback?: string): string {
  const base =
    latinSlugPart(title) ||
    (titleFallback ? latinSlugPart(titleFallback) : '') ||
    'song'
  return `${base}-${randomSlugSuffix()}`
}

export function inputToSong(input: SongInput, id?: string): Song {
  return {
    id:
      id ??
      slugifySongId(
        input.titleEn ?? input.titleTa ?? 'song',
        input.titleEn ? input.titleTa : undefined,
      ),
    titleTa: input.titleTa,
    titleEn: input.titleEn,
    titleTranslit: input.titleTranslit ?? input.titleEn,
    language: input.language,
    originalKey: input.originalKey,
    timeSignature: input.timeSignature ?? '4/4',
    tags: input.tags ?? [],
    chordproContent: input.chordproContent,
  }
}

/** Offline demo catalog only (no persistence). */
export function demoCatalogSongs(): Song[] {
  return [...sampleSongs]
}

export function getDemoSong(id: string): Song | undefined {
  return sampleSongs.find((s) => s.id === id)
}