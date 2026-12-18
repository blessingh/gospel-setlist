import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

type WorshipRole = 'admin' | 'church_admin' | 'leader' | 'musician' | 'viewer'
type MemberRole = 'admin' | 'leader' | 'musician' | 'viewer'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const TEAM_LOGIN_EMAIL_DOMAIN = 'login.gospel-setlist.app'

function normalizeLoginUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function isValidLoginUsername(username: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{2,31}$/.test(username)
}

async function assertCallerIsAdmin(
  supabaseUrl: string,
  anonKey: string,
  serviceKey: string,
  authHeader: string,
) {
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const {
    data: { user },
    error,
  } = await userClient.auth.getUser()
  if (error || !user) throw new Error('Unauthorized')

  const adminClient = createClient(supabaseUrl, serviceKey)
  const { data: settings } = await adminClient
    .from('gs_user_settings')
    .select('worship_role')
    .eq('user_id', user.id)
    .maybeSingle()

  const role = settings?.worship_role as string | undefined
  if (role !== 'admin') {
    throw new Error('Forbidden')
  }

  return { user, adminClient, callerRole: role as WorshipRole }
}

function normalizeWorshipRole(role: string): WorshipRole {
  if (role === 'leader') return 'church_admin'
  return role as WorshipRole
}

function assertValidWorshipRole(role: string): WorshipRole {
  const allowed = new Set(['admin', 'church_admin', 'musician', 'viewer', 'leader'])
  if (!allowed.has(role)) throw new Error('Invalid role')
  const normalized = normalizeWorshipRole(role)
  if (normalized === 'church_admin' || normalized === 'musician' || normalized === 'viewer') {
    return normalized
  }
  if (normalized === 'admin') return 'admin'
  throw new Error('Invalid role')
}

async function syncUserOrganizations(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  organizationIds: string[],
  memberRole: MemberRole = 'musician',
) {
  const uniqueIds = [...new Set(organizationIds.filter(Boolean))]
  const { data: existing } = await adminClient
    .from('gs_organization_members')
    .select('organization_id')
    .eq('user_id', userId)

  const existingIds = new Set(
    (existing ?? []).map((r) => r.organization_id as string),
  )
  const nextIds = new Set(uniqueIds)

  const toRemove = [...existingIds].filter((id) => !nextIds.has(id))
  const toAdd = [...nextIds].filter((id) => !existingIds.has(id))

  if (toRemove.length > 0) {
    const { error } = await adminClient
      .from('gs_organization_members')
      .delete()
      .eq('user_id', userId)
      .in('organization_id', toRemove)
    if (error) throw error
  }

  if (toAdd.length > 0) {
    const { error } = await adminClient.from('gs_organization_members').insert(
      toAdd.map((organization_id) => ({
        organization_id,
        user_id: userId,
        role: memberRole,
      })),
    )
    if (error) throw error
  }

  const { data: settings } = await adminClient
    .from('gs_user_settings')
    .select('active_organization_id')
    .eq('user_id', userId)
    .maybeSingle()

  const active = settings?.active_organization_id as string | undefined
  if (!active || (uniqueIds.length > 0 && !uniqueIds.includes(active))) {
    await adminClient.from('gs_user_settings').upsert({
      user_id: userId,
      active_organization_id: uniqueIds[0] ?? null,
      updated_at: new Date().toISOString(),
    })
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    if (!supabaseUrl || !anonKey || !serviceKey) {
      throw new Error('Server misconfigured')
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) throw new Error('Missing Authorization')

    const { user: caller, adminClient } = await assertCallerIsAdmin(
      supabaseUrl,
      anonKey,
      serviceKey,
      authHeader,
    )

    const body = await req.json()
    const action = body.action as string

    if (action === 'listOrganizations') {
      const { data, error } = await adminClient
        .from('gs_organizations')
        .select('id, name, slug')
        .order('name')
      if (error) throw error
      return json({ organizations: data ?? [] })
    }

    if (action === 'createOrganization') {
      const name = String(body.name ?? '').trim()
      const slug = normalizeSlug(String(body.slug ?? ''))
      if (!name || !slug) throw new Error('Name and slug required')

      const { data, error } = await adminClient
        .from('gs_organizations')
        .insert({ name, slug })
        .select('id, name, slug')
        .single()
      if (error) throw error
      return json({ organization: data })
    }

    if (action === 'list') {
      const { data: listData, error } = await adminClient.auth.admin.listUsers({
        perPage: 200,
      })
      if (error) throw error

      const ids = listData.users.map((u) => u.id)
      const [{ data: settingsRows }, { data: memberRows }, { data: orgRows }] =
        await Promise.all([
          adminClient
            .from('gs_user_settings')
            .select('user_id, display_name, worship_role, login_username')
            .in('user_id', ids),
          adminClient
            .from('gs_organization_members')
            .select('user_id, organization_id, role')
            .in('user_id', ids),
          adminClient.from('gs_organizations').select('id, name, slug'),
        ])

      const settingsById = new Map(
        (settingsRows ?? []).map((r) => [r.user_id as string, r]),
      )
      const orgById = new Map(
        (orgRows ?? []).map((o) => [o.id as string, o]),
      )
      const orgsByUser = new Map<
        string,
        { id: string; name: string; slug: string; memberRole: string }[]
      >()

      for (const row of memberRows ?? []) {
        const org = orgById.get(row.organization_id as string)
        if (!org) continue
        const list = orgsByUser.get(row.user_id as string) ?? []
        list.push({
          id: org.id as string,
          name: org.name as string,
          slug: org.slug as string,
          memberRole: row.role as string,
        })
        orgsByUser.set(row.user_id as string, list)
      }

      const users = listData.users.map((u) => {
        const row = settingsById.get(u.id)
        return {
          id: u.id,
          email: u.email ?? '',
          displayName:
            (row?.display_name as string | undefined) ??
            (u.user_metadata?.display_name as string | undefined) ??
            '',
          role: normalizeWorshipRole(
            (row?.worship_role as string | undefined) ?? 'musician',
          ),
          loginUsername: (row?.login_username as string | undefined) ?? '',
          organizations: orgsByUser.get(u.id) ?? [],
          createdAt: u.created_at,
        }
      })

      return json({ users })
    }

    if (action === 'create') {
      let email = String(body.email ?? '').trim().toLowerCase()
      const password = String(body.password ?? '')
      const displayName = String(body.displayName ?? '').trim()
      const role = assertValidWorshipRole(String(body.role ?? 'musician'))
      const loginUsername = normalizeLoginUsername(
        String(body.loginUsername ?? ''),
      )
      const organizationIds = Array.isArray(body.organizationIds)
        ? (body.organizationIds as string[])
        : []

      if (loginUsername && !isValidLoginUsername(loginUsername)) {
        throw new Error(
          'Username: 3–32 chars, lowercase letters, numbers, _ or -',
        )
      }
      if (!email && loginUsername) {
        email = `${loginUsername}@${TEAM_LOGIN_EMAIL_DOMAIN}`
      }
      if (!email || !password || password.length < 6) {
        throw new Error('Email or username, and password (min 6 chars) required')
      }
      if (organizationIds.length === 0) {
        throw new Error('Select at least one church')
      }

      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          display_name: displayName || loginUsername || email.split('@')[0],
        },
      })
      if (error) throw error
      if (!data.user) throw new Error('Create failed')

      await adminClient.from('gs_user_settings').upsert({
        user_id: data.user.id,
        display_name: displayName || loginUsername || email.split('@')[0],
        worship_role: role,
        login_username: loginUsername || null,
        active_organization_id: organizationIds[0],
        updated_at: new Date().toISOString(),
      })

      await syncUserOrganizations(
        adminClient,
        data.user.id,
        organizationIds,
        role === 'admin'
          ? 'admin'
          : role === 'church_admin'
            ? 'leader'
            : 'musician',
      )

      return json({
        user: {
          id: data.user.id,
          email: data.user.email,
          displayName,
          role,
          organizationIds,
        },
      })
    }

    if (action === 'updateRole') {
      const userId = String(body.userId ?? '')
      const role = assertValidWorshipRole(String(body.role ?? ''))
      if (!userId) throw new Error('userId and role required')

      const { error } = await adminClient.from('gs_user_settings').upsert({
        user_id: userId,
        worship_role: role,
        updated_at: new Date().toISOString(),
      })
      if (error) throw error
      return json({ ok: true })
    }

    if (action === 'updateUserOrganizations') {
      const userId = String(body.userId ?? '')
      const organizationIds = Array.isArray(body.organizationIds)
        ? (body.organizationIds as string[])
        : []
      if (!userId) throw new Error('userId required')
      if (organizationIds.length === 0) {
        throw new Error('Select at least one church')
      }

      await syncUserOrganizations(adminClient, userId, organizationIds)
      return json({ ok: true })
    }

    if (action === 'setPassword') {
      const userId = String(body.userId ?? '')
      const password = String(body.password ?? '')
      if (!userId || password.length < 6) {
        throw new Error('userId and password (min 6 chars) required')
      }
      if (userId === caller.id) {
        throw new Error('Use Profile to change your own password')
      }

      const [{ data: settings }, { data: authData }] = await Promise.all([
        adminClient
          .from('gs_user_settings')
          .select('login_username')
          .eq('user_id', userId)
          .maybeSingle(),
        adminClient.auth.admin.getUserById(userId),
      ])

      const email = authData?.user?.email ?? ''
      const isTeamLogin =
        Boolean(settings?.login_username) ||
        email.endsWith(`@${TEAM_LOGIN_EMAIL_DOMAIN}`)

      if (!isTeamLogin) {
        throw new Error(
          'Only shared team logins can be reset here. Personal users use Profile.',
        )
      }

      const { error } = await adminClient.auth.admin.updateUserById(userId, {
        password,
      })
      if (error) throw error
      return json({ ok: true })
    }

    if (action === 'delete') {
      const userId = String(body.userId ?? '')
      if (!userId) throw new Error('userId required')
      if (userId === caller.id) throw new Error('Cannot delete your own account')

      const { error } = await adminClient.auth.admin.deleteUser(userId)
      if (error) throw error
      return json({ ok: true })
    }

    throw new Error('Unknown action')
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Request failed'
    const status =
      message === 'Unauthorized'
        ? 401
        : message === 'Forbidden'
          ? 403
          : 400
    return json({ error: message }, status)
  }
})