import type { AuthUser } from './AuthProvider'
import type { OrganizationMembership } from '../supabase/org'

/** `gs_user_settings.worship_role` (leader in DB is migrated to church_admin). */
export type UserRole = 'admin' | 'church_admin' | 'musician' | 'viewer'

/** App administrator — churches, users, delete songs from catalog. */
export function isAppAdmin(user: AuthUser | null | undefined): boolean {
  return user?.role === 'admin'
}

/** @deprecated Use isAppAdmin or canManageOrgCatalog */
export function isAdmin(user: AuthUser | null | undefined): boolean {
  return isAppAdmin(user)
}

export function isChurchAdmin(user: AuthUser | null | undefined): boolean {
  return user?.role === 'church_admin'
}

export function isViewer(user: AuthUser | null | undefined): boolean {
  return user?.role === 'viewer'
}

/** Edit songs, setlists, setlist membership — not app-level user/church admin. */
export function canManageOrgCatalog(
  user: AuthUser | null | undefined,
  activeMembership: Pick<OrganizationMembership, 'memberRole'> | undefined,
): boolean {
  if (!user || user.isDemo) return false
  if (user.role === 'admin' || user.role === 'church_admin') return true
  const r = activeMembership?.memberRole
  return r === 'admin' || r === 'leader'
}

/** Remove a row from `gs_songs` (catalog delete). App admin only. */
export function canDeleteCatalogSongs(
  user: AuthUser | null | undefined,
): boolean {
  return user?.role === 'admin'
}