import { youtubeSearchUrlForSong } from '../lib/songs/youtubeSearchForSong'
import type { Song } from '../types/song'

type SongYoutubeSearchButtonProps = {
  song: Pick<Song, 'titleTa' | 'titleEn' | 'titleTranslit' | 'language'>
  className?: string
}

function IconYoutubeSearch() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      aria-hidden
      fill="currentColor"
    >
      <path d="M8 5v14l11-7L8 5z" />
    </svg>
  )
}

export function SongYoutubeSearchButton({
  song,
  className = 'song-page-icon-btn song-page-icon-btn--youtube',
}: SongYoutubeSearchButtonProps) {
  const href = youtubeSearchUrlForSong(song)
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      title="Search YouTube for this song"
      aria-label="Search YouTube for this song"
    >
      <IconYoutubeSearch />
    </a>
  )
}