/**
 * Sign in and set worship_role = admin on your own gs_user_settings row.
 * Usage: PROMOTE_EMAIL=... PROMOTE_PASSWORD=... npm run promote:admin
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'

function loadEnv() {
  const path = resolve(import.meta.dirname, '../.env')
  if (!existsSync(path)) throw new Error('Missing .env')
  const vars: Record<string, string> = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) vars[m[1].trim()] = m[2].trim()
  }
  return vars
}

async function main() {
  const env = loadEnv()
  const email = process.env.PROMOTE_EMAIL ?? process.env.SEED_EMAIL
  const password = process.env.PROMOTE_PASSWORD ?? process.env.SEED_PASSWORD
  if (!email || !password) {
    throw new Error('Set PROMOTE_EMAIL and PROMOTE_PASSWORD (or SEED_EMAIL / SEED_PASSWORD)')
  }

  const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  const userId = data.user?.id
  if (!userId) throw new Error('No user id')

  const { error: upsertErr } = await supabase.from('gs_user_settings').upsert(
    {
      user_id: userId,
      worship_role: 'admin',
      display_name:
        (data.user.user_metadata?.display_name as string | undefined) ??
        email.split('@')[0],
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )
  if (upsertErr) throw upsertErr

  console.log(`Admin granted for ${email} (${userId})`)
  console.log('Sign out and sign in again in the app (or refresh) to pick up the role.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})