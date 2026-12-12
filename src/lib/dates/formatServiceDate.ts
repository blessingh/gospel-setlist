import type { SetlistKind } from '../../types/setlist'
import {
  formatCalendarDateShort,
  parseCalendarDate,
} from './calendarDate'

/**
 * Date line for Sunday worship setlists (calendar service_date, local formatting).
 */
export function formatSundayServiceDate(iso: string): string {
  return formatCalendarDateShort(iso)
}

export function formatServiceDate(
  iso: string | null,
  options?: { kind?: SetlistKind },
): string {
  if (!iso) return '—'
  if (options?.kind === 'sunday') {
    return formatSundayServiceDate(iso)
  }
  const date = parseCalendarDate(iso)
  if (!date) return iso
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}