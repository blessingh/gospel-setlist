import { supabase } from '../supabaseClient'

export type UsageDailyRow = {
  date: string
  users: number
  active_seconds: number
  sessions: number
}

export type UsageUserRow = {
  user_id: string
  email: string
  display_name: string
  active_seconds: number
  days_active: number
  session_starts: number
}

export type AdminUsageReport = {
  from: string
  to: string
  daily: UsageDailyRow[]
  summary: {
    distinct_users: number
    active_seconds: number
    session_starts: number
  }
  by_user: UsageUserRow[]
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function usageReportRange(days: number): { from: string; to: string } {
  const to = new Date()
  const from = new Date()
  from.setUTCDate(from.getUTCDate() - Math.max(1, days - 1))
  return { from: isoDate(from), to: isoDate(to) }
}

export async function fetchAdminUsageReport(
  from: string,
  to: string,
): Promise<AdminUsageReport> {
  if (!supabase) {
    throw new Error('Sign in is required')
  }
  const { data, error } = await supabase.rpc('gs_admin_usage_report', {
    p_from: from,
    p_to: to,
  })
  if (error) throw new Error(error.message)
  const raw = data as AdminUsageReport | null
  if (!raw?.summary) {
    throw new Error('Could not load usage report')
  }
  return {
    from: raw.from,
    to: raw.to,
    daily: raw.daily ?? [],
    summary: raw.summary,
    by_user: raw.by_user ?? [],
  }
}