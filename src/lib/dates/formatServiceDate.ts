import type { SetlistKind } from '../../types/setlist'

/**
 * Date line for Sunday worship setlists.
 * We say "Next Sunday · Dec 14" — not the calendar weekday (service_date is the
 * Sunday you plan for, and may not match locale weekday on mis-keyed data).
 */
export function formatSundayServiceDate(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function formatServiceDate(
  iso: string | null,
  options?: { kind?: SetlistKind },
): string {
  if (!iso) return '—'
  if (options?.kind === 'sunday') {
    return formatSundayServiceDate(iso)
  }
  return new Date(iso + 'T12:00:00').toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}