export const SONG_DELETE_WARNINGS = [
  'This permanently removes the song from your church library.',
  'Songs still on setlists must be removed from those setlists first.',
  'This cannot be undone.',
] as const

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