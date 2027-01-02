import type { Song } from '../../types/song'

type SongTitles = Pick<Song, 'titleTa' | 'titleEn' | 'titleTranslit' | 'language'>

/** Query text for YouTube results (Tamil + English title when both exist). */
export function youtubeSearchQueryForSong(song: SongTitles): string {
  const ta = song.titleTa?.trim()
  const en = (song.titleEn ?? song.titleTranslit)?.trim()

  if (ta && en && ta !== en) {
    return `${ta} ${en}`
  }
  if (ta) return ta
  if (en) return en
  return song.language === 'en' ? 'christian worship song' : 'tamil christian song'
}

export function youtubeSearchUrlForSong(song: SongTitles): string {
  const query = youtubeSearchQueryForSong(song)
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}

export function openYoutubeSearchForSong(song: SongTitles): void {
  window.open(youtubeSearchUrlForSong(song), '_blank', 'noopener,noreferrer')
}