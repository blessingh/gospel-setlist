import { isCalendarDateBeforeToday } from '../lib/dates/calendarDate'
import type { SetlistSummary } from '../types/setlist'

const emptySongNotes = {} as Record<string, string>
const emptySongTeamKeys = {} as SetlistSummary['songTeamKeys']
const emptySongMedleyIds = {} as SetlistSummary['songMedleyIds']
const emptySongSections = {} as SetlistSummary['songSections']

export const sampleSetlists: SetlistSummary[] = [
  {
    id: 'sl-sun-1-dec14',
    title: 'Sunday Dec 13 — 1st service',
    serviceDate: '2026-12-13',
    kind: 'sunday',
    sundaySlot: 'first',
    scope: 'shared',
    isFavorite: true,
    songCount: 6,
    songIds: [
      'magimai-unakke',
      'yesuve-thuthippom',
      'devan-anbu',
      'karthar-nanmai',
      'en-yesu-raajaa',
      'balamaaga',
    ],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareSlug: 'sun-dec14-first',
    shareEnabled: true,
    notes: 'Call to worship in Tamil; last song ×2',
  },
  {
    id: 'sl-sun-2-dec14',
    title: 'Sunday Dec 13 — 2nd service',
    serviceDate: '2026-12-13',
    kind: 'sunday',
    sundaySlot: 'second',
    scope: 'shared',
    isFavorite: false,
    songCount: 5,
    songIds: [
      'ellorum-potrida',
      'ummaiyallamal',
      'nandri-solli',
      'raajaa-vaa',
      'thuthippen-naan',
    ],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareSlug: 'sun-dec14-second',
    shareEnabled: true,
    notes: 'Slightly shorter set; communion after song 3',
  },
  {
    id: 'sl-rehearsal',
    title: 'Thursday Rehearsal',
    serviceDate: '2026-12-11',
    kind: 'general',
    scope: 'shared',
    isFavorite: false,
    songCount: 4,
    songIds: ['balamaaga', 'devan-anbu', 'magimai-unakke', 'yesuve-thuthippom'],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareSlug: 'rehearsal-dec-11',
    shareEnabled: true,
  },
  {
    id: 'sl-my-practice',
    title: 'My practice — Tamil set',
    serviceDate: '2026-12-15',
    kind: 'general',
    scope: 'personal',
    isFavorite: true,
    songCount: 3,
    songIds: ['nan-umidam', 'thuthippen-naan', 'karthar-vaarthai'],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareEnabled: false,
  },
  {
    id: 'sl-youth',
    title: 'Youth service',
    serviceDate: '2026-12-21',
    kind: 'general',
    scope: 'shared',
    isFavorite: false,
    songCount: 5,
    songIds: [
      'raajaa-vaa',
      'en-yesu-raajaa',
      'ellorum-potrida',
      'yesuve-thuthippom',
      'amazing-grace-en',
    ],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareSlug: 'youth-dec-21',
    shareEnabled: true,
  },
  {
    id: 'sl-sun-1-nov30',
    title: 'Sunday Nov 30 — 1st service',
    serviceDate: '2025-11-30',
    kind: 'sunday',
    sundaySlot: 'first',
    scope: 'shared',
    isFavorite: false,
    songCount: 4,
    songIds: ['sthothiram-idhu', 'paralokathil', 'karthar-nanmai', 'nandri-solli'],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareSlug: 'sun-nov30-first',
    shareEnabled: true,
  },
  {
    id: 'sl-sun-2-nov30',
    title: 'Sunday Nov 30 — 2nd service',
    serviceDate: '2025-11-30',
    kind: 'sunday',
    sundaySlot: 'second',
    scope: 'shared',
    isFavorite: false,
    songCount: 3,
    songIds: ['ummaiyallamal', 'balamaaga', 'how-great-thou-art'],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareSlug: 'sun-nov30-second',
    shareEnabled: true,
  },
  {
    id: 'sl-acoustic-personal',
    title: 'Acoustic medley (personal)',
    serviceDate: null,
    kind: 'general',
    scope: 'personal',
    isFavorite: true,
    songCount: 2,
    songIds: ['devan-anbu', 'nan-umidam'],
    songNotes: emptySongNotes,
    songTeamKeys: emptySongTeamKeys,
    songMedleyIds: emptySongMedleyIds,
    songSections: emptySongSections,
    shareEnabled: true,
    shareSlug: 'acoustic-personal',
  },
]

export function isPastSetlist(date: string | null): boolean {
  if (!date) return false
  return isCalendarDateBeforeToday(date)
}

export function filterSetlists(
  lists: SetlistSummary[],
  tab: import('../types/setlist').SetlistTab,
): SetlistSummary[] {
  switch (tab) {
    case 'upcoming':
      return lists.filter(
        (s) => s.serviceDate && !isPastSetlist(s.serviceDate),
      )
    case 'past':
      return lists.filter((s) => s.serviceDate && isPastSetlist(s.serviceDate))
    case 'favorites':
      return lists.filter((s) => s.isFavorite)
    case 'mine':
      return lists.filter((s) => s.scope === 'personal')
    case 'shared':
      return lists.filter((s) => s.scope === 'shared')
    default:
      return lists
  }
}

/** Group Sunday services on the same date (1st + 2nd) */
export function groupSundaySetlists(lists: SetlistSummary[]) {
  const sundays = lists.filter((s) => s.kind === 'sunday' && s.serviceDate)
  const other = lists.filter((s) => s.kind !== 'sunday' || !s.serviceDate)

  const byDate = new Map<string, SetlistSummary[]>()
  for (const s of sundays) {
    const d = s.serviceDate!.slice(0, 10)
    const group = byDate.get(d) ?? []
    group.push(s)
    byDate.set(d, group)
  }

  const groups = Array.from(byDate.entries())
    .map(([date, items]) => ({
      date,
      items: items.sort((a, b) =>
        a.sundaySlot === 'first' ? -1 : b.sundaySlot === 'first' ? 1 : 0,
      ),
    }))
    .sort((a, b) => a.date.localeCompare(b.date))

  return { groups, other }
}