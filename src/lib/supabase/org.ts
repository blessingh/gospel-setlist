import type { UserRole } from '../auth/roles'
import { supabase } from '../supabaseClient'

/** Primary church slug for new users and default song catalog. */
export const PRIMARY_ORG_SLUG = 'cog-pudur'

export interface Organization {
  id: string
  name: string
  slug: string
}

export type OrganizationMembership = Organization & {
  memberRole: 'admin' | 'leader' | 'musician' | 'viewer'
}

const orgBySlug = new Map<string, string>()
let sessionActiveOrg: { userId: string; orgId: string } | null = null

export function clearOrganizationSessionCache(): void {
  sessionActiveOrg = null
  orgBySlug.clear()
}

export async function getOrganizationIdBySlug(slug: string): Promise<string> {
  const cached = orgBySlug.get(slug)
  if (cached) return cached
  if (!supabase) throw new Error('Supabase is not configured')

  const { data, error } = await supabase
    .from('gs_organizations')
    .select('id')
    .eq('slug', slug)
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? `Organization not found: ${slug}`)
  }

  orgBySlug.set(slug, data.id)
  return data.id
}

export async function listAllOrganizations(): Promise<Organization[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('gs_organizations')
    .select('id, name, slug')
    .order('name')

  if (error) throw new Error(error.message)
  return (data ?? []) as Organization[]
}

export async function listOrganizationsForUser(
  userId: string,
): Promise<OrganizationMembership[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('gs_organization_members')
    .select('role, organization:gs_organizations ( id, name, slug )')
    .eq('user_id', userId)

  if (error) throw new Error(error.message)

  return (data ?? [])
    .map((row) => {
      const org = row.organization as Organization | Organization[] | null
      const o = Array.isArray(org) ? org[0] : org
      if (!o) return null
      return {
        ...o,
        memberRole: row.role as OrganizationMembership['memberRole'],
      }
    })
    .filter((x): x is OrganizationMembership => x !== null)
}

export async function getOrganizationIdsForUser(userId: string): Promise<string[]> {
  const memberships = await listOrganizationsForUser(userId)
  return memberships.map((m) => m.id)
}

export async function fetchActiveOrganizationId(userId: string): Promise<string> {
  if (
    sessionActiveOrg?.userId === userId &&
    sessionActiveOrg.orgId
  ) {
    return sessionActiveOrg.orgId
  }

  if (!supabase) {
    return getOrganizationIdBySlug(PRIMARY_ORG_SLUG)
  }

  const { data: settings } = await supabase
    .from('gs_user_settings')
    .select('active_organization_id')
    .eq('user_id', userId)
    .maybeSingle()

  const fromSettings = settings?.active_organization_id as string | undefined
  if (fromSettings) {
    sessionActiveOrg = { userId, orgId: fromSettings }
    return fromSettings
  }

  const memberships = await listOrganizationsForUser(userId)
  const primary =
    memberships.find((m) => m.slug === PRIMARY_ORG_SLUG) ?? memberships[0]

  if (primary) {
    await setActiveOrganizationId(userId, primary.id)
    return primary.id
  }

  return getOrganizationIdBySlug(PRIMARY_ORG_SLUG)
}

export async function setActiveOrganizationId(
  userId: string,
  organizationId: string,
): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('gs_user_settings').upsert(
    {
      user_id: userId,
      active_organization_id: organizationId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )
  if (error) throw new Error(error.message)
  sessionActiveOrg = { userId, orgId: organizationId }
}

/** Song catalog + create setlist target (active church). */
export async function getActiveOrganizationId(userId?: string): Promise<string> {
  if (!supabase) return getOrganizationIdBySlug(PRIMARY_ORG_SLUG)
  if (!userId) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return getOrganizationIdBySlug(PRIMARY_ORG_SLUG)
    return fetchActiveOrganizationId(user.id)
  }
  return fetchActiveOrganizationId(userId)
}

/** @deprecated Use getActiveOrganizationId */
export async function getDefaultOrganizationId(): Promise<string> {
  return getActiveOrganizationId()
}

export async function createOrganization(input: {
  name: string
  slug: string
}): Promise<Organization> {
  if (!supabase) throw new Error('Supabase is not configured')
  const slug = input.slug.trim().toLowerCase()
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('Slug: lowercase letters, numbers, and hyphens only')
  }

  const { data, error } = await supabase
    .from('gs_organizations')
    .insert({ name: input.name.trim(), slug })
    .select('id, name, slug')
    .single()

  if (error || !data) throw new Error(error?.message ?? 'Create failed')
  orgBySlug.set(slug, data.id)
  return data as Organization
}

export function worshipRoleToMemberRole(
  role: UserRole,
): OrganizationMembership['memberRole'] {
  if (role === 'admin') return 'admin'
  if (role === 'church_admin') return 'leader'
  if (role === 'viewer') return 'viewer'
  return 'musician'
}