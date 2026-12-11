import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth/AuthProvider'
import { isAdmin } from '../lib/auth/roles'

export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <p className="text-muted text-sm" aria-live="polite">
        Loading…
      </p>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!isAdmin(user)) {
    return (
      <div className="app-card space-y-3 p-6 text-sm" role="alert">
        <h1 className="text-lg font-semibold">Access denied</h1>
        <p>User management is available to worship team admins only.</p>
        <Link to="/songs" className="underline">
          Back to songs
        </Link>
      </div>
    )
  }

  return <>{children}</>
}