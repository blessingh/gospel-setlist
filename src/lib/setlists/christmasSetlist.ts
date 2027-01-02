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

/** Dec 18 – Dec 26 (local calendar): one week before Christmas through Boxing Day. */
export function isChristmasHomeSeason(now = new Date()): boolean {
  if (now.getMonth() !== 11) return false
  const day = now.getDate()
  return day >= 18 && day <= 26
}

function serviceDateInCurrentChristmasYear(
  iso: string,
  now: Date,
): boolean {
  const d = parseCalendarDate(iso)
  if (!d) return false
  if (d.getFullYear() !== now.getFullYear()) return false
  if (d.getMonth() !== 11) return false
  return d.getDate() <= 26
}

/** Home tab: Christmas lists during Dec 18–26 only. */
export function shouldShowChristmasSetlistOnHome(
  setlist: SetlistSummary,
  now = new Date(),
): boolean {
  if (!isChristmasSetlist(setlist)) return false
  if (!isChristmasHomeSeason(now)) return false
  if (!setlist.serviceDate) return true
  if (!isCalendarDateBeforeToday(setlist.serviceDate)) return true
  if (serviceDateInCurrentChristmasYear(setlist.serviceDate, now)) {
    return true
  }
  return false
}

export function christmasSetlistsForHome(
  lists: SetlistSummary[],
  now = new Date(),
): SetlistSummary[] {
  if (!isChristmasHomeSeason(now)) return []
  return lists
    .filter((s) => shouldShowChristmasSetlistOnHome(s, now))
    .sort((a, b) => {
      const da = a.serviceDate ?? '9999-12-31'
      const db = b.serviceDate ?? '9999-12-31'
      return da.localeCompare(db) || a.title.localeCompare(b.title)
    })
}