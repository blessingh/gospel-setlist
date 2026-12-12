import type { SetlistSummary } from '../../types/setlist'
import type { Song } from '../../types/song'
import { buildSetlistReferenceModel } from './setlistReferenceModel'

/** Song titles in share reference (image + text). */
export type SetlistReferenceTitleLanguage = 'ta' | 'en'

export function songDisplayTitle(
  song: Song,
  language: SetlistReferenceTitleLanguage = 'ta',
): string {
  if (language === 'en') {
    return (
      song.titleEn?.trim() ||
      song.titleTranslit?.trim() ||
      song.titleTa?.trim() ||
      'Untitled'
    )
  }
  return (
    song.titleTa?.trim() ||
    song.titleEn?.trim() ||
    song.titleTranslit?.trim() ||
    'Untitled'
  )
}

export function findSundaySiblingSetlist(
  setlists: SetlistSummary[],
  current: SetlistSummary,
): SetlistSummary | null {
  if (current.kind !== 'sunday' || !current.serviceDate) return null
  const match = setlists.find(
    (s) =>
      s.id !== current.id &&
      s.kind === 'sunday' &&
      s.serviceDate === current.serviceDate &&
      s.sundaySlot &&
      current.sundaySlot &&
      s.sundaySlot !== current.sundaySlot,
  )
  return match ?? null
}

export function formatSetlistsReferenceText(
  setlists: SetlistSummary[],
  getSong: (id: string) => Song | undefined,
  titleLanguage: SetlistReferenceTitleLanguage = 'ta',
): string {
  const model = buildSetlistReferenceModel(setlists, getSong, titleLanguage)
  const parts: string[] = []

  if (model.dateLabel) {
    parts.push(`SetList · ${model.dateLabel}`)
    parts.push('')
  } else {
    parts.push('SetList')
    parts.push('')
  }

  model.services.forEach((service, i) => {
    if (i > 0) parts.push('')
    const heading = service.serviceTitle.toUpperCase()
    parts.push(heading)
    parts.push('—'.repeat(Math.min(heading.length, 28)))

    if (service.sections.length === 0) {
      parts.push('(no songs yet)')
      return
    }

    for (const block of service.sections) {
      parts.push('')
      parts.push(block.label)
      for (const row of block.songs) {
        let line = `${row.index}. ${row.title} — ${row.key}`
        if (row.note) line += ` (${row.note})`
        parts.push(line)
      }
    }
  })

  return parts.join('\n').trim()
}

export function setlistsForReferenceShare(
  current: SetlistSummary,
  sibling: SetlistSummary | null,
  includeBoth: boolean,
): SetlistSummary[] {
  if (includeBoth && sibling) {
    return [current, sibling]
  }
  return [current]
}