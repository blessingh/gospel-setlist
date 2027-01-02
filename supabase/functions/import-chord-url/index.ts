/**
 * Fetches supported chord sites and returns aligned chart text.
 * Deploy includes ../_shared/ (Supabase CLI or Dashboard with shared files).
 */

import { fetchChordsForChristImport } from './_shared/chordsForChristImport.ts'
import { isChordsForChristHost } from './_shared/chordsForChristUrl.ts'
import { parseChordImportPage } from './_shared/chordImportRouter.ts'
import { assertAllowedChordImportUrl } from './_shared/allowedImportUrl.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: cors })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  try {
    const { url } = (await req.json()) as { url?: string }
    if (!url?.trim()) {
      return json({ error: 'Missing url' }, 400)
    }

    const parsedUrl = assertAllowedChordImportUrl(url)
    const host = parsedUrl.hostname.replace(/^www\./, '')

    if (isChordsForChristHost(host)) {
      return json(await fetchChordsForChristImport(parsedUrl))
    }

    const res = await fetch(parsedUrl.href, {
      headers: {
        'User-Agent':
          'GospelSetlistChordImport/1.0 (+https://github.com/gospel-setlist)',
        Accept: 'text/html',
      },
      redirect: 'follow',
    })

    if (!res.ok) {
      return json({ error: `Could not load page (${res.status})` }, 502)
    }

    const html = await res.text()
    return json(parseChordImportPage(html, parsedUrl.href, host))
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Import failed'
    return json({ error: message }, 400)
  }
})