import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useAuth } from '../lib/auth/AuthProvider'

export function LoginPage() {
  const { user, signIn, signUp, signInDemo, supabaseReady } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo =
    (location.state as { from?: string } | null)?.from?.startsWith('/login')
      ? '/'
      : (location.state as { from?: string } | null)?.from ?? '/'
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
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
        ? await signIn(email, password)
        : await signUp(email, password, displayName)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    navigate(redirectTo)
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="app-card overflow-hidden p-0">
        <div className="home-hero__glow home-hero__glow--sm" aria-hidden />
        <div className="relative p-6">
          <h1 className="text-2xl font-semibold">
            {mode === 'in' ? 'Sign in' : 'Create account'}
          </h1>
          <p className="text-muted mt-1 text-sm">
            Sign in to view Sunday setlists, songs, and your team&apos;s plans.
          </p>
        </div>
      </div>

      <form className="app-card space-y-3 p-5" onSubmit={(e) => void handleSubmit(e)}>
        {mode === 'up' && (
          <label className="block text-sm">
            <span className="text-label text-xs">Display name</span>
            <input
              className="field-input mt-1 w-full px-3 py-2"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </label>
        )}
        <label className="block text-sm">
          <span className="text-label text-xs">Email</span>
          <input
            type="email"
            className="field-input mt-1 w-full px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label className="block text-sm">
          <span className="text-label text-xs">Password</span>
          <input
            type="password"
            className="field-input mt-1 w-full px-3 py-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
          />
        </label>
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary w-full py-2.5 text-sm" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Sign up'}
        </button>
      </form>

      <div className="space-y-2 text-center text-sm">
        <button
          type="button"
          className="text-muted underline"
          onClick={() => setMode(mode === 'in' ? 'up' : 'in')}
        >
          {mode === 'in' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
        </button>
        {!supabaseReady && (
          <p>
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
          </p>
        )}
      </div>
    </div>
  )
}