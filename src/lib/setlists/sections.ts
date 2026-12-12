export type SetlistSongSection =
  | 'opening'
  | 'worship'
  | 'offering'
  | 'communion'

/** Typical Sunday order in the setlist UI */
export const SETLIST_SONG_SECTIONS: SetlistSongSection[] = [
  'opening',
  'worship',
  'offering',
  'communion',
]

/** Setlist-only grouping labels (shown as subheadings in the set order list). */
export const SETLIST_SONG_SECTION_LABEL: Record<SetlistSongSection, string> = {
  opening: 'Opening song',
  worship: 'Worship',
  offering: 'Offering',
  communion: 'Communion',
}

const SECTION_SET = new Set<string>(SETLIST_SONG_SECTIONS)

export function normalizeSetlistSongSection(
  value: string | null | undefined,
): SetlistSongSection {
  if (value && SECTION_SET.has(value)) {
    return value as SetlistSongSection
  }
  return 'worship'
}

/** Group setlist songs by section; order within each group follows setlist position. */
export function groupSetlistSongsBySection<T extends { id: string }>(
  songs: T[],
  songSections: Record<string, SetlistSongSection>,
): Array<{ section: SetlistSongSection; items: T[] }> {
  const buckets = new Map<SetlistSongSection, T[]>()
  for (const sec of SETLIST_SONG_SECTIONS) {
    buckets.set(sec, [])
  }
  for (const song of songs) {
    const sec = normalizeSetlistSongSection(songSections[song.id])
    buckets.get(sec)!.push(song)
  }
  return SETLIST_SONG_SECTIONS.filter(
    (section) => buckets.get(section)!.length > 0,
  ).map((section) => ({
    section,
    items: buckets.get(section)!,
  }))
}