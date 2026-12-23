import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../lib/auth/AuthProvider'
import {
  fetchActiveOrganizationId,
  listOrganizationsForUser,
  setActiveOrganizationId,
  type OrganizationMembership,
} from '../lib/supabase/org'
import { invalidateSongCatalogLoad } from '../lib/cache/loadSongCatalog'

export function useUserOrganizations() {
  const { user, supabaseReady } = useAuth()
  const [memberships, setMemberships] = useState<OrganizationMembership[]>([])
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const loadedForUserId = useRef<string | null>(null)

  const reload = useCallback(async () => {
    if (!user || !supabaseReady || user.isDemo) {
      setMemberships([])
      setActiveOrgId(null)
      setLoading(false)
      loadedForUserId.current = null
      return
    }
    const showSpinner = loadedForUserId.current !== user.id
    if (showSpinner) setLoading(true)
    try {
      const [list, active] = await Promise.all([
        listOrganizationsForUser(user.id),
        fetchActiveOrganizationId(user.id),
      ])
      setMemberships(list)
      setActiveOrgId(active)
      loadedForUserId.current = user.id
    } finally {
      setLoading(false)
    }
  }, [supabaseReady, user])

  useEffect(() => {
    void reload()
  }, [reload])

  const setActiveOrg = useCallback(
    async (organizationId: string) => {
      if (!user || user.isDemo) return
      await setActiveOrganizationId(user.id, organizationId)
      setActiveOrgId(organizationId)
      invalidateSongCatalogLoad()
      window.dispatchEvent(new Event('gs:org-changed'))
    },
    [user],
  )

  return {
    memberships,
    activeOrgId,
    loading,
    setActiveOrg,
    reload,
    hasMultiple: memberships.length > 1,
  }
}