import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AppMark } from '../components/AppMark'
import { LoginMusicHeroDecor } from '../components/LoginMusicDecor'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useAuth } from '../lib/auth/AuthProvider'
import { APP_NAME, APP_TAGLINE } from '../lib/branding'

export function LoginPage() {
  const { user, signIn, signUp, signInDemo, supabaseReady } = useAuth()
  const navigate = useNavigate()
  const homeAfterLogin = '/'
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
    return <Navigate to={homeAfterLogin} replace />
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
    navigate(homeAfterLogin, { replace: true })
  }

  return (
    <div className="login-page">
      <div className="login-page__panel app-card">
        <div className="login-page__hero" aria-hidden>
          <LoginMusicHeroDecor />
          <div className="login-page__glow" />
          <div className="login-page__brand">
            <span className="login-page__logo">
              <AppMark size={44} />
            </span>
            <div className="login-page__brand-copy">
              <p className="login-page__app-name">{APP_NAME}</p>
              <p className="login-page__tagline">{APP_TAGLINE}</p>
            </div>
          </div>
        </div>

        <div className="login-page__body">
          <h1 className="login-page__title">
            {mode === 'in' ? 'Welcome!' : 'Create account'}
          </h1>
          {mode === 'up' && (
            <p className="login-page__lead">
              Team logins are set up by your worship admin.
            </p>
          )}

          <form
            className="login-page__form"
            onSubmit={(e) => void handleSubmit(e)}
          >
            {mode === 'in' ? (
              <label className="login-page__field">
                <span className="sr-only">Email or username</span>
                <input
                  className="login-page__input"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="Email or username"
                  autoFocus
                />
              </label>
            ) : (
              <>
                <label className="login-page__field">
                  <span className="sr-only">Email</span>
                  <input
                    type="email"
                    className="login-page__input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="Email"
                  />
                </label>
                <label className="login-page__field">
                  <span className="sr-only">Username (optional)</span>
                  <input
                    className="login-page__input"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    autoComplete="username"
                    placeholder="Username (optional)"
                  />
                </label>
                <label className="login-page__field">
                  <span className="sr-only">Display name</span>
                  <input
                    className="login-page__input"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    autoComplete="name"
                    placeholder="Display name"
                  />
                </label>
              </>
            )}

            <label className="login-page__field">
              <span className="sr-only">Password</span>
              <input
                type="password"
                className="login-page__input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                placeholder="Password"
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