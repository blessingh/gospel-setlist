import type { SetlistSongSection } from './sections'

export const SETLIST_SECTION_CHIP_CLASS: Record<SetlistSongSection, string> = {
  opening: 'setlist-section-chip--opening',
  worship: 'setlist-section-chip--worship',
  offering: 'setlist-section-chip--offering',
  communion: 'setlist-section-chip--communion',
}