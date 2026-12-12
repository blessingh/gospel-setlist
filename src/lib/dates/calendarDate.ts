/**
 * Worship `service_date` is a calendar day (YYYY-MM-DD), not a UTC instant.
 * Always format and compare using local date parts — never `Date.parse('YYYY-MM-DD')` alone.
 */

export function normalizeServiceDate(
  raw: string | null | undefined,
): string | null {
  if (raw == null || raw === '') return null
  const m = String(raw).trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  return `${m[1]}-${m[2]}-${m[3]}`
}

export function localDateToIso(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Next Sunday on the device's calendar (today if already Sunday). */
export function nextSundayIso(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekday = d.getDay()
  const daysUntil = weekday === 0 ? 0 : 7 - weekday
  d.setDate(d.getDate() + daysUntil)
  return localDateToIso(d)
}

export function parseCalendarDate(iso: string): Date | null {
  const normalized = normalizeServiceDate(iso)
  if (!normalized) return null
  const [y, m, d] = normalized.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatCalendarDateShort(iso: string): string {
  const date = parseCalendarDate(iso)
  if (!date) return iso
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function isCalendarDateBeforeToday(iso: string, now = new Date()): boolean {
  const date = parseCalendarDate(iso)
  if (!date) return false
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return date < today
}