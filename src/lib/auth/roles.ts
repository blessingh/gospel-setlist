import type { AuthUser } from './AuthProvider'

export type UserRole = 'admin' | 'musician' | 'viewer'

export function isAdmin(user: AuthUser | null | undefined): boolean {
  return user?.role === 'admin'
}

export function isViewer(user: AuthUser | null | undefined): boolean {
  return user?.role === 'viewer'
}