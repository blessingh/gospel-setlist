import { useAuth } from '../lib/auth/AuthProvider'
import {
  canDeleteCatalogSongs,
  canManageOrgCatalog,
  isAppAdmin,
} from '../lib/auth/roles'
import { useUserOrganizations } from './useUserOrganizations'

export function useCatalogPermissions() {
  const { user, loading: authLoading } = useAuth()
  const { memberships, activeOrgId, loading: orgLoading } = useUserOrganizations()
  const activeMembership = memberships.find((m) => m.id === activeOrgId)
  const loading = authLoading || orgLoading

  return {
    loading,
    user,
    canManageCatalog: canManageOrgCatalog(user, activeMembership),
    canDeleteFromCatalog: canDeleteCatalogSongs(user),
    isAppAdmin: isAppAdmin(user),
  }
}