import type {
  SetlistKind,
  SetlistScope,
  SundayServiceSlot,
} from '../../types/setlist'

export interface CreateSetlistInput {
  title: string
  scope: SetlistScope
  serviceDate: string | null
  kind: SetlistKind
  sundaySlot?: SundayServiceSlot
  notes?: string
  songIds?: string[]
  shareEnabled?: boolean
  /** Church/org; defaults to user’s active church */
  organizationId?: string
}

export interface UpdateSetlistInput {
  title?: string
  serviceDate?: string | null
  notes?: string | null
}