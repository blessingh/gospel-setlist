import { useAuth } from '../lib/auth/AuthProvider'
import { useAppUsageTelemetry } from '../lib/usage/useAppUsageTelemetry'

/** Invisible hook host — records active time for real Supabase sessions. */
export function AppUsageTelemetry() {
  const { user, supabaseReady } = useAuth()
  const enabled = Boolean(supabaseReady && user && !user.isDemo)
  useAppUsageTelemetry(enabled)
  return null
}