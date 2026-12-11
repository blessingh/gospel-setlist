import type { Song } from '../types/song'
import { minorSampleSongs } from './minorSampleSongs'
import { tamilSampleSongs } from './tamilSampleSongs'

const englishSongs: Song[] = [
  {
    id: 'amazing-grace-en',
    titleEn: 'Amazing Grace',
    language: 'en',
    originalKey: 'G',
    timeSignature: '3/4',
    tags: ['english', 'hymn'],
    chordproContent: `{key: G}
{chord_style: number}
{start_of_verse: VERSE 1}
[1]Amazing [1]grace how [4]sweet the [1]sound
That [1]saved a [5]wretch like [1]me
{end_of_verse}`,
  },
  {
    id: 'how-great-thou-art',
    titleEn: 'How Great Thou Art',
    language: 'en',
    originalKey: 'C',
    timeSignature: '4/4',
    tags: ['english', 'hymn'],
    chordproContent: `{key: C}
{chord_style: number}
{start_of_verse: VERSE 1}
[1]
O Lord my God, when I in awesome wonder
[4]     [1]        [5]        [1]
Consider all the worlds thy hands have made
{end_of_verse}`,
  },
]

/** Full offline catalog for demo */
export const sampleSongs: Song[] = [
  ...tamilSampleSongs,
  ...minorSampleSongs,
  ...englishSongs,
]

export function getSongById(id: string): Song | undefined {
  return sampleSongs.find((s) => s.id === id)
}