export const SONG_DELETE_WARNINGS = [
  'This permanently removes the song from your church library.',
  'The song will also be removed from any setlists that include it.',
  'This cannot be undone.',
] as const

export function formatSongDeleteError(message: string): string {
  const lower = message.toLowerCase()
  if (
    lower.includes('foreign key') ||
    lower.includes('violates') ||
    lower.includes('restrict')
  ) {
    return 'Could not delete this song. It may still be referenced elsewhere — try again or contact support.'
  }
  return message
}

export function songDeleteDescription(
  titles: string[],
  totalCount: number,
): string {
  const shown = titles.slice(0, 3).filter(Boolean)
  const names = shown.map((t) => `“${t}”`).join(', ')
  const extra = totalCount - shown.length
  if (totalCount === 1 && shown[0]) {
    return `You are about to remove ${names} from the library.`
  }
  if (extra > 0) {
    return `You are about to remove ${totalCount} songs, including ${names} and ${extra} more.`
  }
  return `You are about to remove ${totalCount} songs: ${names}.`
}