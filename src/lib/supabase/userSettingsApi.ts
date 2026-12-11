import type { UserPreferences } from '../../hooks/usePreferences'
import type { UserRole } from '../auth/roles'
import { supabase } from '../supabaseClient'

export interface UserSettingsRow {
  display_name: string | null
  default_notation: string | null
  default_key: string | null
  theme: string | null
  worship_role: string | null
}

export async function fetchUserSettings(
  userId: string,
): Promise<UserSettingsRow | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('gs_user_settings')
    .select(
      'display_name, default_notation, default_key, theme, worship_role',
    )
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data
}

export function settingsToPrefs(
  row: UserSettingsRow | null,
): Partial<UserPreferences> {
  if (!row) return {}
  const theme =
    row.theme === 'dark' || row.theme === 'light' ? row.theme : undefined
  const notation =
    row.default_notation === 'letter' || row.default_notation === 'number'
      ? row.default_notation
      : undefined
  return {
    ...(theme ? { theme } : {}),
    ...(notation ? { notation } : {}),
    ...(row.default_key ? { userKey: row.default_key } : {}),
  }
}

export function worshipRoleFromSettings(
  row: UserSettingsRow | null,
): UserRole | null {
  const r = row?.worship_role
  if (r === 'admin' || r === 'leader') return 'admin'
  if (r === 'musician' || r === 'viewer') return r
  return null
}

export async function saveUserSettings(
  userId: string,
  prefs: UserPreferences,
): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('gs_user_settings').upsert(
    {
      user_id: userId,
      default_notation: prefs.notation,
      default_key: prefs.userKey,
      theme: prefs.theme,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (error) throw new Error(error.message)
}