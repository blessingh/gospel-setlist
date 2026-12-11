import { normalizeLoginUsername } from '../auth/loginUsername'
import { supabase } from '../supabaseClient'

export async function setManagedUserLoginUsername(
  userId: string,
  loginUsername: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')
  const username = normalizeLoginUsername(loginUsername)
  const { error } = await supabase
    .from('gs_user_settings')
    .update({
      login_username: username,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)

  if (error) throw new Error(error.message)
}