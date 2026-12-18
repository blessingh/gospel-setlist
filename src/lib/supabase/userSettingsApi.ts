import { parseFavoriteTransposeKeys } from '../chords/favoriteTransposeKeys'
import type { UserPreferences } from '../../hooks/usePreferences'
import type { UserRole } from '../auth/roles'
import { supabase } from '../supabaseClient'

export interface UserSettingsRow {
  display_name: string | null
  login_username: string | null
  default_notation: string | null
  default_key: string | null
  theme: string | null
  worship_role: string | null
  favorite_transpose_keys: string[] | null
}

export async function fetchUserSettings(
  userId: string,
): Promise<UserSettingsRow | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('gs_user_settings')
    .select(
      'display_name, login_username, default_notation, default_key, theme, worship_role, favorite_transpose_keys',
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
  const favoriteTransposeKeys =
    row.favorite_transpose_keys != null
      ? parseFavoriteTransposeKeys(row.favorite_transpose_keys)
      : undefined

  return {
    ...(theme ? { theme } : {}),
    ...(notation ? { notation } : {}),
    ...(row.default_key ? { userKey: row.default_key } : {}),
    ...(favoriteTransposeKeys !== undefined
      ? { favoriteTransposeKeys }
      : {}),
  }
}

export function worshipRoleFromSettings(
  row: UserSettingsRow | null,
): UserRole | null {
  const r = row?.worship_role
  if (r === 'admin') return 'admin'
  if (r === 'church_admin' || r === 'leader') return 'church_admin'
  if (r === 'musician' || r === 'viewer') return r
  return null
}

export async function updateUserDisplayName(
  userId: string,
  displayName: string,
): Promise<void> {
  if (!supabase) return
  const name = displayName.trim()
  if (!name) throw new Error('Display name is required')

  const { error } = await supabase.from('gs_user_settings').upsert(
    {
      user_id: userId,
      display_name: name,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )
  if (error) throw new Error(error.message)

  const { error: metaErr } = await supabase.auth.updateUser({
    data: { display_name: name },
  })
  if (metaErr) throw new Error(metaErr.message)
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
      favorite_transpose_keys: parseFavoriteTransposeKeys(
        prefs.favoriteTransposeKeys,
        [],
      ),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (error) throw new Error(error.message)
}