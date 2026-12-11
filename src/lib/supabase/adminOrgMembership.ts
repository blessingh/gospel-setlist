import { supabase } from '../supabaseClient'
import type { UserOrganizationRef } from './adminUsersApi'

type MemberRole = UserOrganizationRef['memberRole']

export async function fetchMembershipsByUserIds(
  userIds: string[],
): Promise<Map<string, UserOrganizationRef[]>> {
  const map = new Map<string, UserOrganizationRef[]>()
  if (!supabase || userIds.length === 0) return map

  const { data: memberRows, error } = await supabase
    .from('gs_organization_members')
    .select('user_id, role, organization:gs_organizations ( id, name, slug )')
    .in('user_id', userIds)

  if (error) throw new Error(error.message)

  for (const row of memberRows ?? []) {
    const org = row.organization as
      | { id: string; name: string; slug: string }
      | { id: string; name: string; slug: string }[]
      | null
    const o = Array.isArray(org) ? org[0] : org
    if (!o) continue

    const list = map.get(row.user_id as string) ?? []
    list.push({
      id: o.id,
      name: o.name,
      slug: o.slug,
      memberRole: row.role as MemberRole,
    })
    map.set(row.user_id as string, list)
  }

  return map
}

export async function syncUserOrganizationMemberships(
  userId: string,
  organizationIds: string[],
  memberRole: MemberRole = 'musician',
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')

  const uniqueIds = [...new Set(organizationIds.filter(Boolean))]
  if (uniqueIds.length === 0) {
    throw new Error('Select at least one church')
  }

  const { data: existing, error: readErr } = await supabase
    .from('gs_organization_members')
    .select('organization_id')
    .eq('user_id', userId)

  if (readErr) throw new Error(readErr.message)

  const existingIds = new Set(
    (existing ?? []).map((r) => r.organization_id as string),
  )
  const nextIds = new Set(uniqueIds)

  const toRemove = [...existingIds].filter((id) => !nextIds.has(id))
  const toAdd = [...nextIds].filter((id) => !existingIds.has(id))

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from('gs_organization_members')
      .delete()
      .eq('user_id', userId)
      .in('organization_id', toRemove)
    if (error) throw new Error(error.message)
  }

  if (toAdd.length > 0) {
    const { error } = await supabase.from('gs_organization_members').insert(
      toAdd.map((organization_id) => ({
        organization_id,
        user_id: userId,
        role: memberRole,
      })),
    )
    if (error) throw new Error(error.message)
  }
}