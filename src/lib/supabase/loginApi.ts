import {
  isValidLoginUsername,
  looksLikeEmail,
  normalizeLoginUsername,
  teamLoginEmailForUsername,
} from '../auth/loginUsername'
import { supabase } from '../supabaseClient'

export async function resolveLoginEmail(identifier: string): Promise<string> {
  const trimmed = identifier.trim()
  if (!trimmed) return ''

  if (looksLikeEmail(trimmed)) {
    return trimmed.toLowerCase()
  }

  const normalized = normalizeLoginUsername(trimmed)
  if (!isValidLoginUsername(normalized)) return ''

  if (!supabase) {
    return teamLoginEmailForUsername(normalized)
  }

  const { data, error } = await supabase.rpc('gs_resolve_login_email', {
    p_identifier: normalized,
  })

  if (error) {
    const missingRpc =
      error.message.includes('gs_resolve_login_email') ||
      error.code === 'PGRST202'
    if (missingRpc) return teamLoginEmailForUsername(normalized)
    throw new Error(error.message)
  }

  const fromDb = data as string | null
  if (fromDb) return fromDb

  return teamLoginEmailForUsername(normalized)
}

export async function saveLoginUsernameForCurrentUser(
  loginUsername: string,
): Promise<void> {
  if (!supabase) return
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const username = normalizeLoginUsername(loginUsername)
  const { error } = await supabase.from('gs_user_settings').upsert(
    {
      user_id: user.id,
      login_username: username,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (error) throw new Error(error.message)
}