/**
 * Seed demo songs + setlists into Supabase (empty catalog only).
 * Requires .env with VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.
 * Sign in as a user with admin role first, or set worship_role in SQL:
 *   update gs_user_settings set worship_role = 'admin' where user_id = 'YOUR-UUID';
 *
 * Usage: npm run seed:db
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { sampleSongs } from '../src/data/sampleSongs'
import { sampleSetlists } from '../src/data/sampleSetlists'

function loadEnv() {
  const path = resolve(import.meta.dirname, '../.env')
  if (!existsSync(path)) throw new Error('Missing test-setlist/.env')
  const text = readFileSync(path, 'utf8')
  const vars: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) vars[m[1].trim()] = m[2].trim()
  }
  return vars
}

async function main() {
  const env = loadEnv()
  const url = env.VITE_SUPABASE_URL
  const anon = env.VITE_SUPABASE_ANON_KEY
  if (!url || !anon || anon.includes('REPLACE')) {
    throw new Error('Set real VITE_SUPABASE_ANON_KEY in .env')
  }

  const email = process.env.SEED_EMAIL
  const password = process.env.SEED_PASSWORD
  if (!email || !password) {
    throw new Error(
      'Set SEED_EMAIL and SEED_PASSWORD env vars to an admin-capable user',
    )
  }

  const supabase = createClient(url, anon)
  const { error: signErr } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (signErr) throw signErr

  const { data: org, error: orgErr } = await supabase
    .from('gs_organizations')
    .select('id')
    .eq('slug', 'default')
    .single()
  if (orgErr || !org) throw orgErr ?? new Error('No default org — run migration 004')

  const { count } = await supabase
    .from('gs_songs')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', org.id)

  if ((count ?? 0) === 0) {
    const rows = sampleSongs.map((song) => ({
      organization_id: org.id,
      slug: song.id,
      title_ta: song.titleTa ?? null,
      title_en: song.titleEn ?? null,
      title_translit: song.titleTranslit ?? null,
      language: song.language,
      original_key: song.originalKey,
      time_signature: song.timeSignature,
      tags: song.tags ?? [],
      chordpro_content: song.chordproContent,
    }))
    const { error } = await supabase.from('gs_songs').insert(rows)
    if (error) throw new Error(`Songs: ${error.message}`)
    console.log(`Inserted ${rows.length} songs`)
  } else {
    console.log(`Songs already present (${count})`)
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('No session')

  const { count: slCount } = await supabase
    .from('gs_setlists')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', org.id)

  if ((slCount ?? 0) === 0) {
    const { data: songRows } = await supabase
      .from('gs_songs')
      .select('id, slug')
      .eq('organization_id', org.id)
    const slugToUuid = new Map(
      (songRows ?? []).map((r) => [r.slug as string, r.id as string]),
    )

    for (const sample of sampleSetlists) {
      const { data: inserted, error } = await supabase
        .from('gs_setlists')
        .insert({
          organization_id: org.id,
          title: sample.title,
          service_date: sample.serviceDate,
          notes: sample.notes ?? null,
          is_shared: sample.scope === 'shared',
          owner_user_id: user.id,
          kind: sample.kind,
          sunday_slot: sample.sundaySlot ?? null,
          share_enabled: sample.shareEnabled,
          scope: sample.scope,
          legacy_id: sample.id,
          share_slug: sample.shareSlug ?? null,
        })
        .select('id')
        .single()
      if (error || !inserted) throw new Error(error?.message ?? 'setlist')

      const items = sample.songIds
        .map((slug, index) => {
          const songUuid = slugToUuid.get(slug)
          if (!songUuid) return null
          return {
            setlist_id: inserted.id,
            song_id: songUuid,
            position: index + 1,
          }
        })
        .filter(Boolean)

      if (items.length) {
        const { error: itemErr } = await supabase
          .from('gs_setlist_items')
          .insert(items)
        if (itemErr) throw itemErr
      }

      if (sample.isFavorite) {
        await supabase.from('gs_setlist_favorites').upsert({
          user_id: user.id,
          setlist_id: inserted.id,
        })
      }
    }
    console.log(`Inserted ${sampleSetlists.length} setlists`)
  } else {
    console.log(`Setlists already present (${slCount})`)
  }

  console.log('Done.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})