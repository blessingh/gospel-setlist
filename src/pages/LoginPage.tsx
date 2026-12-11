import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useAuth } from '../lib/auth/AuthProvider'
import { APP_NAME } from '../lib/branding'

export function LoginPage() {
  const { user, signIn, signUp, signInDemo, supabaseReady } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo =
    (location.state as { from?: string } | null)?.from?.startsWith('/login')
      ? '/'
      : (location.state as { from?: string } | null)?.from ?? '/'
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [identifier, setIdentifier] = useState('')
  const [email, setEmail] = useState('')
  const [loginUsername, setLoginUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useDocumentTitle(mode === 'in' ? 'Sign in' : 'Create account')

  if (user && (supabaseReady ? !user.isDemo : true)) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const result =
      mode === 'in'
        ? await signIn(identifier, password)
        : await signUp(
            email,
            password,
            displayName,
            loginUsername || undefined,
          )
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    navigate(redirectTo)
  }

  return (
    <div className="login-page">
      <div className="login-page__panel app-card">
        <div className="login-page__hero" aria-hidden>
          <div className="login-page__glow" />
          <div className="login-page__brand">
            <span className="login-page__logo">♪</span>
            <div>
              <p className="login-page__app-name">{APP_NAME}</p>
              <p className="login-page__tagline">
                Tamil &amp; English charts · Sunday setlists · your worship team
              </p>
            </div>
          </div>
        </div>

        <div className="login-page__body">
          <h1 className="login-page__title">
            {mode === 'in' ? 'Welcome back' : 'Join the team'}
          </h1>
          <p className="login-page__lead">
            {mode === 'in'
              ? 'Sign in with your email or a shared team username.'
              : 'Create a personal account, or ask an admin for a shared team login.'}
          </p>

          <form
            className="login-page__form"
            onSubmit={(e) => void handleSubmit(e)}
          >
            {mode === 'in' ? (
              <label className="login-page__field">
                <span className="text-label text-xs">Email or username</span>
                <input
                  className="field-input mt-1 w-full px-3 py-2.5"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="you@church.org or cog-team"
                  autoFocus
                />
              </label>
            ) : (
              <>
                <label className="login-page__field">
                  <span className="text-label text-xs">Email</span>
                  <input
                    type="email"
                    className="field-input mt-1 w-full px-3 py-2.5"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="name@church.org"
                  />
                </label>
                <label className="login-page__field">
                  <span className="text-label text-xs">
                    Username{' '}
                    <span className="text-muted font-normal">(optional)</span>
                  </span>
                  <input
                    className="field-input mt-1 w-full px-3 py-2.5"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    autoComplete="username"
                    placeholder="e.g. cog-pudur-team"
                  />
                </label>
                <label className="login-page__field">
                  <span className="text-label text-xs">Display name</span>
                  <input
                    className="field-input mt-1 w-full px-3 py-2.5"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    autoComplete="name"
                    placeholder="How the team sees you"
                  />
                </label>
              </>
            )}

            <label className="login-page__field">
              <span className="text-label text-xs">Password</span>
              <input
                type="password"
                className="field-input mt-1 w-full px-3 py-2.5"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                placeholder={mode === 'in' ? '••••••••' : 'At least 6 characters'}
              />
            </label>

            {error && (
              <p
                className="login-page__error banner banner--error text-sm"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary login-page__submit w-full py-2.5 text-sm"
              disabled={busy}
            >
              {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="login-page__footer">
            <button
              type="button"
              className="login-page__toggle text-sm"
              onClick={() => {
                setMode(mode === 'in' ? 'up' : 'in')
                setError(null)
              }}
            >
              {mode === 'in'
                ? 'Need an account? Create one'
                : 'Already have an account? Sign in'}
            </button>
            {!supabaseReady && (
              <button
                type="button"
                className="btn-secondary px-4 py-2 text-sm"
                onClick={() => {
                  signInDemo()
                  navigate('/')
                }}
              >
                Continue as demo admin
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}