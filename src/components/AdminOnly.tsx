import { Navigate } from 'react-router-dom'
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
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}