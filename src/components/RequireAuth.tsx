import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth/AuthProvider'

function isPublicSharedSetlistPath(pathname: string, searchParams: URLSearchParams) {
  if (!/^\/setlists\/[^/]+$/.test(pathname)) return false
  return searchParams.has('s') || searchParams.has('share')
}

export function RequireAuth() {
  const { user, loading, supabaseReady } = useAuth()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  if (isPublicSharedSetlistPath(location.pathname, searchParams)) {
    return <Outlet />
  }

  if (loading) {
    return (
      <p className="text-muted text-sm" aria-live="polite">
        Loading…
      </p>
    )
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  if (supabaseReady && user.isDemo) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  return <Outlet />
}