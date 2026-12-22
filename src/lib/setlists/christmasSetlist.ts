import type { SetlistSummary } from '../../types/setlist'
import {
  isCalendarDateBeforeToday,
  parseCalendarDate,
} from '../dates/calendarDate'

const CHRISTMAS_TITLE =
  /\b(christmas|xmas|carol\s*service|carols?|nativity|advent\s*service)\b/i

/** Setlists whose title reads as a Christmas / carol service list. */
export function isChristmasSetlist(setlist: SetlistSummary): boolean {
  return CHRISTMAS_TITLE.test(setlist.title.trim())
}

/** Share image theme when every setlist in the export is Christmas-themed. */
export function isChristmasReferenceTheme(setlists: SetlistSummary[]): boolean {
  return setlists.length > 0 && setlists.every((s) => isChristmasSetlist(s))
}

/** Dec 1 – Jan 6 (local calendar). */
export function isAdventChristmasSeason(now = new Date()): boolean {
  const month = now.getMonth()
  const day = now.getDate()
  if (month === 11) return true
  if (month === 0 && day <= 6) return true
  return false
}

function serviceDateInCurrentHolidayYear(
  iso: string,
  now: Date,
): boolean {
  const d = parseCalendarDate(iso)
  if (!d) return false
  const year = now.getFullYear()
  const month = now.getMonth()
  const serviceYear = d.getFullYear()
  const serviceMonth = d.getMonth()
  if (serviceMonth === 11 && serviceYear === year) return true
  if (month === 0 && serviceMonth === 11 && serviceYear === year - 1) return true
  if (serviceMonth === 0 && serviceYear === year && d.getDate() <= 6) return true
  return false
}

/** Home tab: surface Christmas lists even without a service date (custom lists). */
export function shouldShowChristmasSetlistOnHome(
  setlist: SetlistSummary,
  now = new Date(),
): boolean {
  if (!isChristmasSetlist(setlist)) return false
  if (!setlist.serviceDate) return true
  if (!isCalendarDateBeforeToday(setlist.serviceDate)) return true
  if (
    isAdventChristmasSeason(now) &&
    serviceDateInCurrentHolidayYear(setlist.serviceDate, now)
  ) {
    return true
  }
  return false
}

export function christmasSetlistsForHome(
  lists: SetlistSummary[],
  now = new Date(),
): SetlistSummary[] {
  return lists
    .filter((s) => shouldShowChristmasSetlistOnHome(s, now))
    .sort((a, b) => {
      const da = a.serviceDate ?? '9999-12-31'
      const db = b.serviceDate ?? '9999-12-31'
      return da.localeCompare(db) || a.title.localeCompare(b.title)
    })
}