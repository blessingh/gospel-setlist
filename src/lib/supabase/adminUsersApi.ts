import type { UserRole } from '../auth/roles'
import { supabase } from '../supabaseClient'
import {
  isValidLoginUsername,
  normalizeLoginUsername,
  teamLoginEmailForUsername,
} from '../auth/loginUsername'
import {
  fetchMembershipsByUserIds,
  syncUserOrganizationMemberships,
} from './adminOrgMembership'
import { setManagedUserLoginUsername } from './adminUserLoginApi'
import {
  createOrganization,
  listAllOrganizations,
  worshipRoleToMemberRole,
} from './org'

export interface UserOrganizationRef {
  id: string
  name: string
  slug: string
  memberRole?: string
}

export interface ManagedUser {
  id: string
  email: string
  displayName: string
  loginUsername?: string
  role: UserRole | 'leader'
  createdAt: string
  organizations: UserOrganizationRef[]
}

export interface ManagedOrganization {
  id: string
  name: string
  slug: string
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured')

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Sign in required')

  const url = import.meta.env.VITE_SUPABASE_URL as string
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string

  const res = await fetch(`${url}/functions/v1/admin-users`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: anon,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const data = (await res.json()) as T & { error?: string }
  if (!res.ok) {
    throw new Error(
      data.error ??
        (res.status === 404
          ? 'User management API not deployed. Run: npx supabase functions deploy admin-users'
          : `Request failed (${res.status})`),
    )
  }
  if ('error' in data && data.error) throw new Error(data.error)
  return data
}

export async function listManagedOrganizations(): Promise<ManagedOrganization[]> {
  return listAllOrganizations()
}

export async function createManagedOrganization(input: {
  name: string
  slug: string
}): Promise<ManagedOrganization> {
  const organization = await createOrganization(input)

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      const { error } = await supabase.from('gs_organization_members').upsert(
        {
          organization_id: organization.id,
          user_id: user.id,
          role: 'admin',
        },
        { onConflict: 'organization_id,user_id' },
      )
      if (error) throw new Error(error.message)
    }
  }

  return organization
}

export async function listManagedUsers(): Promise<ManagedUser[]> {
  const data = await invoke<{ users: ManagedUser[] }>({ action: 'list' })
  const users = data.users ?? []
  if (users.length === 0) return users

  const memberships = await fetchMembershipsByUserIds(users.map((u) => u.id))
  return users.map((u) => ({
    ...u,
    organizations: memberships.has(u.id)
      ? memberships.get(u.id)!
      : (u.organizations ?? []),
  }))
}

export async function createManagedUser(input: {
  email?: string
  loginUsername?: string
  password: string
  displayName: string
  role: UserRole
  organizationIds: string[]
}): Promise<void> {
  const loginUsername = input.loginUsername
    ? normalizeLoginUsername(input.loginUsername)
    : ''
  if (loginUsername && !isValidLoginUsername(loginUsername)) {
    throw new Error(
      'Username: 3–32 characters, lowercase letters, numbers, _ or -',
    )
  }

  let email = input.email?.trim().toLowerCase() ?? ''
  if (!email && loginUsername) {
    email = teamLoginEmailForUsername(loginUsername)
  }
  if (!email) {
    throw new Error('Enter an email or a team username')
  }

  const { organizationIds, ...createPayload } = input
  const data = await invoke<{ user?: { id: string } }>({
    action: 'create',
    ...createPayload,
    email,
    loginUsername,
    organizationIds,
  })

  const userId = data.user?.id
  if (userId) {
    if (loginUsername) {
      await setManagedUserLoginUsername(userId, loginUsername)
    }
    await syncUserOrganizationMemberships(
      userId,
      organizationIds,
      worshipRoleToMemberRole(input.role),
    )
  }
}

export async function updateManagedUserRole(
  userId: string,
  role: UserRole,
): Promise<void> {
  await invoke({ action: 'updateRole', userId, role })
}

export async function updateManagedUserOrganizations(
  userId: string,
  organizationIds: string[],
): Promise<void> {
  await syncUserOrganizationMemberships(userId, organizationIds)
}

export async function deleteManagedUser(userId: string): Promise<void> {
  await invoke({ action: 'delete', userId })
}

export async function setManagedUserPassword(
  userId: string,
  password: string,
): Promise<void> {
  await invoke({ action: 'setPassword', userId, password })
}