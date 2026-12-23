import { useRef } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth/AuthProvider'
import { canManageOrgCatalog } from '../lib/auth/roles'
import { useUserOrganizations } from '../hooks/useUserOrganizations'

/** Song/setlist catalog writes — same rules as Supabase `gs_is_org_admin`. */
export function CatalogAdminOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const {
    memberships,
    activeOrgId,
    loading: orgLoading,
  } = useUserOrganizations()

  const activeMembership = memberships.find((m) => m.id === activeOrgId)
  const hadAdminAccess = useRef(false)

  const adminOk =
    Boolean(user) && canManageOrgCatalog(user, activeMembership)
  if (adminOk) hadAdminAccess.current = true

  const booting = (loading || orgLoading) && !hadAdminAccess.current

  if (booting) {
    return (
      <p className="text-muted text-sm" aria-live="polite">
        Loading…
      </p>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!adminOk) {
    return (
      <div className="app-card space-y-3 p-6 text-sm">
        <p>
          You need <strong>church admin</strong> (or app administrator) access for
          this church to add or edit songs. Ask an administrator to update your
          role under <strong>Users</strong>.
        </p>
        <p className="text-muted text-xs">
          Active church:{' '}
          {activeMembership?.name ?? memberships[0]?.name ?? 'Church of God — Pudur'}
        </p>
      </div>
    )
  }

  return <>{children}</>
}