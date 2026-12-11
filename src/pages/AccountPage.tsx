import { Link, Navigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useAuth } from '../lib/auth/AuthProvider'
import { isSupabaseConfigured } from '../lib/supabaseClient'

export function AccountPage() {
  const { user, supabaseReady } = useAuth()

  useDocumentTitle('Account')

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const syncLabel = user.isDemo
    ? 'Demo (local only)'
    : supabaseReady
      ? 'Synced with Supabase'
      : 'Offline'

  return (
    <div className="account-page mx-auto max-w-lg space-y-4">
      <div className="app-card account-card p-5">
        <p className="text-label text-xs uppercase tracking-wide">Signed in</p>
        <h1 className="account-card__name mt-1 text-2xl font-semibold">
          {user.displayName}
        </h1>
        <p className="text-muted mt-0.5 text-sm">{user.email}</p>

        <dl className="account-details mt-5">
          <div className="account-details__row">
            <dt>Role</dt>
            <dd className="capitalize">{user.role}</dd>
          </div>
          <div className="account-details__row">
            <dt>Sync</dt>
            <dd>{syncLabel}</dd>
          </div>
        </dl>
      </div>

      <h2 className="px-0.5 text-sm font-semibold">About sharing</h2>
      <div className="app-card p-5 text-sm">
        <p className="text-muted leading-relaxed">
          Team setlists can use a link so musicians see the same order without an
          account. Personal lists stay private until you turn on link sharing from
          the setlist page.
        </p>
        {isSupabaseConfigured() ? (
          <p className="text-muted mt-3 text-xs leading-relaxed">
            Your org uses Supabase with row-level security for invites and roles.
          </p>
        ) : (
          <p className="text-muted mt-3 text-xs leading-relaxed">
            Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to enable cloud sign-in.
          </p>
        )}
      </div>

      <Link to="/setlists?tab=mine" className="text-muted inline-block text-sm underline">
        My personal setlists →
      </Link>
    </div>
  )
}