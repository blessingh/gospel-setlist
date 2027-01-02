import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { FavoriteTransposeKeysEditor } from '../components/FavoriteTransposeKeysEditor'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePreferences } from '../hooks/usePreferences'
import { parseFavoriteTransposeKeys } from '../lib/chords/favoriteTransposeKeys'
import { useUserOrganizations } from '../hooks/useUserOrganizations'
import { useAuth } from '../lib/auth/AuthProvider'
import {
  isTeamSharedLogin,
  TEAM_LOGIN_EMAIL_DOMAIN,
} from '../lib/auth/loginUsername'
import { isAppAdmin } from '../lib/auth/roles'

function signInLabel(user: {
  email: string
  loginUsername?: string
}): string {
  if (user.loginUsername) {
    return `@${user.loginUsername}`
  }
  if (user.email.endsWith(`@${TEAM_LOGIN_EMAIL_DOMAIN}`)) {
    return 'Team login'
  }
  return user.email
}

export function AccountPage() {
  const { user, supabaseReady, updateDisplayName, changePassword } = useAuth()
  const { prefs, update: updatePrefs } = usePreferences()
  const { memberships, activeOrgId } = useUserOrganizations()

  const [displayName, setDisplayName] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileMsg, setProfileMsg] = useState<string | null>(null)
  const [profileErr, setProfileErr] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null)
  const [passwordErr, setPasswordErr] = useState<string | null>(null)

  useDocumentTitle('Profile')

  useEffect(() => {
    if (user) setDisplayName(user.displayName)
  }, [user])

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const activeOrg =
    memberships.find((m) => m.id === activeOrgId) ?? memberships[0] ?? null
  const canEditProfile = supabaseReady && !user.isDemo
  const teamLogin = isTeamSharedLogin(user)
  const canChangePassword = canEditProfile && !teamLogin

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault()
    setProfileErr(null)
    setProfileMsg(null)
    setProfileBusy(true)
    const result = await updateDisplayName(displayName)
    setProfileBusy(false)
    if (result.error) {
      setProfileErr(result.error)
      return
    }
    setProfileMsg('Profile updated')
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault()
    setPasswordErr(null)
    setPasswordMsg(null)
    if (newPassword !== confirmPassword) {
      setPasswordErr('New passwords do not match')
      return
    }
    setPasswordBusy(true)
    const result = await changePassword(currentPassword, newPassword)
    setPasswordBusy(false)
    if (result.error) {
      setPasswordErr(result.error)
      return
    }
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setPasswordMsg('Password updated')
  }

  return (
    <div className="account-page mx-auto max-w-lg space-y-4">
      <div className="app-card account-card overflow-hidden p-0">
        <div className="login-page__hero border-b p-5" style={{ borderColor: 'var(--border)' }}>
          <p className="text-label text-xs uppercase tracking-wide">Profile</p>
          <h1 className="account-card__name mt-1 text-2xl font-semibold">
            {user.displayName}
          </h1>
          <p className="text-muted mt-0.5 font-mono text-sm">
            {signInLabel(user)}
          </p>
        </div>

        <dl className="account-details m-5 mt-0">
          <div className="account-details__row">
            <dt>Role</dt>
            <dd className="capitalize">{user.role}</dd>
          </div>
          {activeOrg && (
            <div className="account-details__row">
              <dt>Active church</dt>
              <dd>{activeOrg.name}</dd>
            </div>
          )}
          {memberships.length > 1 && (
            <div className="account-details__row">
              <dt>Churches</dt>
              <dd>{memberships.map((m) => m.name).join(', ')}</dd>
            </div>
          )}
          <div className="account-details__row">
            <dt>Account</dt>
            <dd>
              {user.isDemo
                ? 'Demo (local)'
                : supabaseReady
                  ? 'Cloud'
                  : 'Offline'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="app-card space-y-3 p-5">
        <h2 className="text-sm font-semibold">Stage transpose shortcuts</h2>
        <FavoriteTransposeKeysEditor
          value={prefs.favoriteTransposeKeys}
          disabled={user.isDemo}
          onChange={(favoriteTransposeKeys) =>
            updatePrefs({
              favoriteTransposeKeys: parseFavoriteTransposeKeys(
                favoriteTransposeKeys,
              ),
            })
          }
        />
        {user.isDemo && (
          <p className="text-muted text-xs">
            Sign in with a cloud account to sync shortcuts across devices.
          </p>
        )}
      </div>

      {canEditProfile && (
        <form className="app-card space-y-3 p-5" onSubmit={(e) => void handleProfileSave(e)}>
          <h2 className="text-sm font-semibold">Display name</h2>
          <p className="text-muted text-xs">
            Shown on Home and setlists. Does not change your sign-in username.
          </p>
          <label className="block text-sm">
            <span className="text-label text-xs">Name</span>
            <input
              className="field-input mt-1 w-full px-3 py-2"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              autoComplete="name"
            />
          </label>
          {profileErr && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {profileErr}
            </p>
          )}
          {profileMsg && (
            <p className="text-sm text-teal-700 dark:text-teal-300" role="status">
              {profileMsg}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary px-4 py-2 text-sm"
            disabled={profileBusy || displayName.trim() === user.displayName}
          >
            {profileBusy ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      )}

      {canEditProfile && teamLogin && (
        <div className="app-card p-5 text-sm">
          <h2 className="font-semibold">Password</h2>
          <p className="text-muted mt-1 text-xs leading-relaxed">
            This is a shared team login. Only a worship admin can set a new
            team password under{' '}
            <Link to="/admin/users" className="underline">
              Users
            </Link>
            .
          </p>
        </div>
      )}

      {canChangePassword && (
        <form
          className="app-card space-y-3 p-5"
          onSubmit={(e) => void handlePasswordSave(e)}
        >
          <h2 className="text-sm font-semibold">Password</h2>
          <p className="text-muted text-xs">
            {user.loginUsername
              ? 'Use your current team password, then choose a new one.'
              : 'Enter your current password, then choose a new one.'}
          </p>
          <label className="block text-sm">
            <span className="text-label text-xs">Current password</span>
            <input
              type="password"
              className="field-input mt-1 w-full px-3 py-2"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <label className="block text-sm">
            <span className="text-label text-xs">New password</span>
            <input
              type="password"
              className="field-input mt-1 w-full px-3 py-2"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </label>
          <label className="block text-sm">
            <span className="text-label text-xs">Confirm new password</span>
            <input
              type="password"
              className="field-input mt-1 w-full px-3 py-2"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </label>
          {passwordErr && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {passwordErr}
            </p>
          )}
          {passwordMsg && (
            <p className="text-sm text-teal-700 dark:text-teal-300" role="status">
              {passwordMsg}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary px-4 py-2 text-sm"
            disabled={passwordBusy}
          >
            {passwordBusy ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}

      {isAppAdmin(user) && (
        <p className="text-muted px-0.5 text-xs">
          Admins:{' '}
          <Link to="/admin/users" className="underline">
            Users
          </Link>
          ,{' '}
          <Link to="/admin/usage" className="underline">
            Usage
          </Link>
          .
        </p>
      )}

      <Link to="/" className="text-muted inline-block text-sm underline">
        ← Back to Home
      </Link>
    </div>
  )
}