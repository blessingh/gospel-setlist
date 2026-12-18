import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminOnly } from '../components/AdminOnly'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import type { UserRole } from '../lib/auth/roles'
import {
  createManagedUser,
  deleteManagedUser,
  setManagedUserPassword,
  listManagedOrganizations,
  listManagedUsers,
  updateManagedUserOrganizations,
  updateManagedUserRole,
  type ManagedOrganization,
  type ManagedUser,
} from '../lib/supabase/adminUsersApi'
import {
  isTeamSharedLogin,
  TEAM_LOGIN_EMAIL_DOMAIN,
} from '../lib/auth/loginUsername'
import { PRIMARY_ORG_SLUG } from '../lib/supabase/org'

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Administrator' },
  { value: 'church_admin', label: 'Church admin' },
  { value: 'musician', label: 'Musician' },
  { value: 'viewer', label: 'Viewer' },
]

const PASSWORD_PLACEHOLDER = 'Min 6 characters (e.g. Welcome123!)'

function normalizeRole(role: ManagedUser['role']): UserRole {
  if (role === 'leader') return 'church_admin'
  if (role === 'admin') return 'admin'
  if (role === 'church_admin') return 'church_admin'
  if (role === 'viewer') return 'viewer'
  return 'musician'
}

function roleBadgeClass(role: UserRole): string {
  return `role-badge role-badge--${role}`
}

function userInitials(u: ManagedUser): string {
  const name = u.displayName?.trim()
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
  }
  return u.email.slice(0, 2).toUpperCase()
}

function avatarColors(seed: string): { bg: string; fg: string } {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash + seed.charCodeAt(i) * (i + 1)) % 360
  }
  const hue = hash
  return {
    bg: `hsl(${hue} 62% 90%)`,
    fg: `hsl(${hue} 42% 32%)`,
  }
}

export function AdminUsersPage() {
  useDocumentTitle('Team users')
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [createKind, setCreateKind] = useState<'team' | 'person'>('team')
  const [email, setEmail] = useState('')
  const [loginUsername, setLoginUsername] = useState(PRIMARY_ORG_SLUG)
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [newRole, setNewRole] = useState<UserRole>('musician')
  const [organizations, setOrganizations] = useState<ManagedOrganization[]>(
    [],
  )
  const [createOrgIds, setCreateOrgIds] = useState<string[]>([])
  const [editingOrgsUserId, setEditingOrgsUserId] = useState<string | null>(
    null,
  )
  const [draftOrgIds, setDraftOrgIds] = useState<string[]>([])
  const [passwordEditUserId, setPasswordEditUserId] = useState<string | null>(
    null,
  )
  const [teamPasswordDraft, setTeamPasswordDraft] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [nextUsers, nextOrgs] = await Promise.all([
        listManagedUsers(),
        listManagedOrganizations(),
      ])
      setUsers(nextUsers)
      setOrganizations(nextOrgs)
      const primary = nextOrgs.find((o) => o.slug === PRIMARY_ORG_SLUG)
      setCreateOrgIds((prev) =>
        prev.length > 0 ? prev : primary ? [primary.id] : nextOrgs[0] ? [nextOrgs[0].id] : [],
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (createOrgIds.length === 0) {
        throw new Error('Select at least one church')
      }
      const username = loginUsername.trim()
      const personEmail = email.trim()
      if (createKind === 'team') {
        if (!username) {
          throw new Error('Team username is required')
        }
      } else if (!personEmail) {
        throw new Error('Email is required for a personal account')
      }

      await createManagedUser({
        email: createKind === 'team' ? undefined : personEmail,
        loginUsername: username || undefined,
        password,
        displayName:
          displayName.trim() ||
          (createKind === 'team' ? `Team (${username})` : ''),
        role: newRole,
        organizationIds: createOrgIds,
      })
      setEmail('')
      setLoginUsername(PRIMARY_ORG_SLUG)
      setDisplayName('')
      setPassword('')
      setNewRole('musician')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    setError(null)
    try {
      await updateManagedUserRole(userId, role)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    }
  }

  function toggleCreateOrg(orgId: string) {
    setCreateOrgIds((prev) =>
      prev.includes(orgId)
        ? prev.filter((id) => id !== orgId)
        : [...prev, orgId],
    )
  }

  function toggleDraftOrg(orgId: string) {
    setDraftOrgIds((prev) =>
      prev.includes(orgId)
        ? prev.filter((id) => id !== orgId)
        : [...prev, orgId],
    )
  }

  function startEditOrgs(user: ManagedUser) {
    setEditingOrgsUserId(user.id)
    setDraftOrgIds(user.organizations.map((o) => o.id))
  }

  async function saveUserOrgs(userId: string) {
    setError(null)
    try {
      if (draftOrgIds.length === 0) {
        throw new Error('Select at least one church')
      }
      await updateManagedUserOrganizations(userId, draftOrgIds)
      setEditingOrgsUserId(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    }
  }

  async function saveTeamPassword(userId: string) {
    setError(null)
    try {
      if (teamPasswordDraft.length < 6) {
        throw new Error('Password must be at least 6 characters')
      }
      await setManagedUserPassword(userId, teamPasswordDraft)
      setPasswordEditUserId(null)
      setTeamPasswordDraft('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password update failed')
    }
  }

  const trimmedUsername = loginUsername.trim().toLowerCase()
  const createUsernameTaken =
    createKind === 'team' &&
    trimmedUsername.length > 0 &&
    users.some(
      (u) => (u.loginUsername ?? '').trim().toLowerCase() === trimmedUsername,
    )

  async function handleRemove(user: ManagedUser) {
    if (
      !window.confirm(
        `Remove ${user.email}? This deletes their login and app data.`,
      )
    ) {
      return
    }
    setError(null)
    try {
      await deleteManagedUser(user.id)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <AdminOnly>
      <div className="admin-users mx-auto max-w-3xl space-y-5">
        <header className="admin-users__hero app-card">
          <div className="admin-users__hero-main">
            <div className="admin-users__hero-icon" aria-hidden>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle
                  cx="9"
                  cy="7"
                  r="4"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-label text-xs uppercase tracking-wide">
                Admin
              </p>
              <h1 className="admin-users__title">Team users</h1>
              <p className="text-muted mt-1 text-sm leading-relaxed">
                Create a shared team login (username + its own password) or
                invite someone with their email.
              </p>
            </div>
          </div>
          {!loading && (
            <div className="admin-users__stat" aria-label={`${users.length} team members`}>
              <span className="admin-users__stat-value">{users.length}</span>
              <span className="admin-users__stat-label">
                {users.length === 1 ? 'member' : 'members'}
              </span>
            </div>
          )}
        </header>

        {error && (
          <p className="admin-users__error banner banner--error" role="alert">
            {error}
          </p>
        )}

        <form
          className="admin-users__card admin-users__card--create app-card"
          onSubmit={(e) => void handleCreate(e)}
        >
          <div className="admin-users__card-head">
            <span className="admin-users__card-icon admin-users__card-icon--teal" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2 className="admin-users__card-title">Add someone</h2>
          </div>

          <div
            className="admin-users__kind-toggle mb-4 flex gap-1 rounded-lg p-1"
            style={{ background: 'var(--segment-track)' }}
            role="tablist"
            aria-label="Account type"
          >
            <button
              type="button"
              role="tab"
              aria-selected={createKind === 'team'}
              className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition ${
                createKind === 'team'
                  ? 'bg-[var(--surface)] shadow-sm'
                  : 'text-muted'
              }`}
              onClick={() => setCreateKind('team')}
            >
              Shared team login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={createKind === 'person'}
              className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition ${
                createKind === 'person'
                  ? 'bg-[var(--surface)] shadow-sm'
                  : 'text-muted'
              }`}
              onClick={() => setCreateKind('person')}
            >
              Personal (email)
            </button>
          </div>

          {createKind === 'team' && (
            <p className="text-muted mb-3 text-xs leading-relaxed">
              One username and password for the whole team — independent from
              anyone&apos;s email login.
            </p>
          )}

          <div className="admin-users__fields">
            {(createKind === 'team' || loginUsername) && (
              <label className="admin-users__field">
                <span className="text-label">
                  {createKind === 'team' ? 'Team username' : 'Username (optional)'}
                </span>
                <input
                  className="field-input w-full px-3 py-2 font-mono text-sm"
                  placeholder={PRIMARY_ORG_SLUG}
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  autoComplete="off"
                  required={createKind === 'team'}
                />
                {createUsernameTaken && (
                  <span className="text-muted mt-1 block text-xs leading-relaxed">
                    This username already exists. To change its password, use{' '}
                    <strong>Password</strong> on that person in the list below
                    (stored passwords cannot be shown).
                  </span>
                )}
              </label>
            )}
            {createKind === 'person' && (
              <label className="admin-users__field admin-users__field--full">
                <span className="text-label">Email</span>
                <input
                  type="email"
                  required
                  className="field-input w-full px-3 py-2"
                  placeholder="name@church.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )}
            <label className="admin-users__field">
              <span className="text-label">Display name</span>
              <input
                className="field-input w-full px-3 py-2"
                placeholder="First name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>
            <label className="admin-users__field">
              <span className="text-label">Role</span>
              <select
                className={`field-input w-full px-3 py-2 admin-users__role-select admin-users__role-select--${newRole}`}
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="admin-users__field admin-users__field--full">
              <legend className="text-label mb-2 block">
                Church access (setlists)
              </legend>
              <div className="admin-users__org-grid">
                {organizations.map((org) => (
                  <label
                    key={org.id}
                    className="admin-users__org-option flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={createOrgIds.includes(org.id)}
                      onChange={() => toggleCreateOrg(org.id)}
                    />
                    <span>{org.name}</span>
                    <span className="text-label font-mono text-xs">
                      {org.slug}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="admin-users__field admin-users__field--full">
              <span className="text-label">
                {createKind === 'team'
                  ? 'Initial team password'
                  : 'Temporary password'}
              </span>
              <input
                type="password"
                required
                minLength={6}
                className="field-input w-full px-3 py-2 font-mono text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={PASSWORD_PLACEHOLDER}
                autoComplete="new-password"
              />
              {createKind === 'team' && (
                <span className="text-muted mt-1 block text-xs leading-relaxed">
                  Only used when you create this login. If the team already
                  exists, set a new password from the list below — we can&apos;t
                  display the current one.
                </span>
              )}
            </label>
          </div>

          <div className="admin-users__role-hints">
            {ROLES.map((r) => (
              <span key={r.value} className={roleBadgeClass(r.value)}>
                {r.label}
              </span>
            ))}
            <span className="text-muted text-xs">
              Admin manages users; Musician edits charts; Viewer reads only.
            </span>
          </div>

          <button
            type="submit"
            className="admin-users__submit"
            disabled={busy || createUsernameTaken}
          >
            {busy
              ? 'Creating…'
              : createKind === 'team'
                ? 'Create team login'
                : 'Create user'}
          </button>
        </form>

        <section className="admin-users__card admin-users__card--list app-card overflow-hidden">
          <div className="admin-users__card-head admin-users__card-head--border">
            <span className="admin-users__card-icon admin-users__card-icon--violet" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle
                  cx="9"
                  cy="7"
                  r="4"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2 className="admin-users__card-title">Everyone on the team</h2>
          </div>

          {loading ? (
            <p className="text-muted px-5 py-8 text-center text-sm">Loading…</p>
          ) : users.length === 0 ? (
            <p className="text-muted px-5 py-8 text-center text-sm">
              No users yet — add your first teammate above.
            </p>
          ) : (
            <ul className="admin-users__list">
              {users.map((u) => {
                const role = normalizeRole(u.role)
                const colors = avatarColors(u.id)
                return (
                  <li key={u.id} className="admin-users__row">
                    <span
                      className="admin-users__avatar"
                      style={{
                        background: colors.bg,
                        color: colors.fg,
                      }}
                      aria-hidden
                    >
                      {userInitials(u)}
                    </span>
                    <div className="admin-users__row-main min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          {u.displayName || u.email}
                        </span>
                        <span className={roleBadgeClass(role)}>
                          {ROLES.find((r) => r.value === role)?.label ?? role}
                        </span>
                      </div>
                      <span className="text-label truncate text-xs">
                        {u.loginUsername
                          ? `@${u.loginUsername} · team login`
                          : u.email.endsWith(`@${TEAM_LOGIN_EMAIL_DOMAIN}`)
                            ? 'Team login (no personal email)'
                            : u.email}
                      </span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {u.organizations.map((org) => (
                          <span
                            key={org.id}
                            className="role-badge role-badge--musician"
                          >
                            {org.slug}
                          </span>
                        ))}
                        {u.organizations.length === 0 && (
                          <span className="text-label text-xs">
                            No churches assigned
                          </span>
                        )}
                      </div>
                      {passwordEditUserId === u.id && (
                        <div className="mt-2 flex flex-wrap items-end gap-2">
                          <label className="min-w-[10rem] flex-1 text-xs">
                            <span className="text-label block">
                              New team password
                            </span>
                            <input
                              type="password"
                              className="field-input mt-1 w-full px-2 py-1.5 font-mono"
                              value={teamPasswordDraft}
                              onChange={(e) =>
                                setTeamPasswordDraft(e.target.value)
                              }
                              minLength={6}
                              placeholder={PASSWORD_PLACEHOLDER}
                              autoComplete="new-password"
                            />
                            <span className="text-muted mt-1 block leading-relaxed">
                              Replaces the current password. The old one
                              can&apos;t be retrieved from the server.
                            </span>
                          </label>
                          <button
                            type="button"
                            className="catalog-add-btn"
                            onClick={() => void saveTeamPassword(u.id)}
                          >
                            Save password
                          </button>
                          <button
                            type="button"
                            className="btn-secondary px-2 py-1 text-xs"
                            onClick={() => setPasswordEditUserId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                      {editingOrgsUserId === u.id && (
                        <div className="admin-users__org-grid mt-2">
                          {organizations.map((org) => (
                            <label
                              key={org.id}
                              className="admin-users__org-option flex cursor-pointer items-center gap-2 text-xs"
                            >
                              <input
                                type="checkbox"
                                checked={draftOrgIds.includes(org.id)}
                                onChange={() => toggleDraftOrg(org.id)}
                              />
                              <span>{org.name}</span>
                            </label>
                          ))}
                          <div className="col-span-full mt-1 flex gap-2">
                            <button
                              type="button"
                              className="catalog-add-btn"
                              onClick={() => void saveUserOrgs(u.id)}
                            >
                              Save churches
                            </button>
                            <button
                              type="button"
                              className="btn-secondary px-2 py-1 text-xs"
                              onClick={() => setEditingOrgsUserId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="admin-users__row-actions">
                      <select
                        className={`field-input admin-users__role-select admin-users__role-select--${role} px-2 py-1.5 text-sm`}
                        value={role}
                        onChange={(e) =>
                          void handleRoleChange(
                            u.id,
                            e.target.value as UserRole,
                          )
                        }
                        aria-label={`Role for ${u.email}`}
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      {isTeamSharedLogin({
                        email: u.email,
                        loginUsername: u.loginUsername,
                      }) && (
                        <button
                          type="button"
                          className="btn-secondary px-2 py-1.5 text-xs"
                          onClick={() => {
                            setPasswordEditUserId(u.id)
                            setTeamPasswordDraft('')
                            setEditingOrgsUserId(null)
                          }}
                        >
                          Reset password
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-secondary px-2 py-1.5 text-xs"
                        onClick={() => {
                          startEditOrgs(u)
                          setPasswordEditUserId(null)
                        }}
                      >
                        Churches
                      </button>
                      <button
                        type="button"
                        className="btn-danger px-3 py-1.5 text-sm"
                        onClick={() => void handleRemove(u)}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <p className="text-muted flex flex-wrap justify-center gap-3 text-center text-sm">
          <Link to="/admin/churches" className="underline">
            Manage churches
          </Link>
          <Link to="/account" className="underline">
            Account
          </Link>
        </p>
      </div>
    </AdminOnly>
  )
}