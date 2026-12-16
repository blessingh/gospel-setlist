# Deploy `import-chord-url` (Import from chord page URL)

The **Import URL** button in the song editor calls a Supabase Edge Function named **`import-chord-url`**.  
If you see **“Failed to send a request to the Edge Function”**, that function is not deployed yet.

Project ref: **`gkjwgoxxkcuqbxfegrgq`**  
Function URL (after deploy):  
`https://gkjwgoxxkcuqbxfegrgq.supabase.co/functions/v1/import-chord-url`

---

## Option A — Supabase CLI (recommended)

From the repo root (`test-setlist`):

```bash
npx supabase login
npx supabase functions deploy import-chord-url --project-ref gkjwgoxxkcuqbxfegrgq
```

Wait until the CLI prints success. Then retry **Import URL** in the app (refresh the page first).

The deploy uploads `supabase/functions/import-chord-url/` and `supabase/functions/_shared/` automatically.

---

## Option B — Supabase Dashboard (no CLI)

Your Functions list should show **`import-chord-url`** in addition to `admin-users` when this is done.

1. Open [Dashboard → Edge Functions](https://supabase.com/dashboard/project/gkjwgoxxkcuqbxfegrgq/functions).
2. Click **Deploy a new function** → **Via Editor** (or **Create function**).
3. Function name: **`import-chord-url`** (must match exactly).
4. Delete the template code. Paste the **entire** contents of:
   `supabase/functions/import-chord-url/index.ts`  
   (one self-contained file — no extra imports to add.)
5. Click **Deploy**.
6. Function **Settings**:
   - **Verify JWT**: **Off** (recommended for this importer).
7. Confirm the URL is  
   `https://gkjwgoxxkcuqbxfegrgq.supabase.co/functions/v1/import-chord-url`

---

## Test from Terminal

Replace `YOUR_ANON_KEY` with the anon/publishable key from **Project Settings → API**:

```bash
curl -sS -X POST \
  'https://gkjwgoxxkcuqbxfegrgq.supabase.co/functions/v1/import-chord-url' \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "apikey: YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://tamilchristiansongs.in/chords/jillaana-kulir-kaatruveesum-neramadhu/"}' \
  | head -c 400
```

You should get JSON with `titleEn`, `titleTa`, `key`, and `rawChart` (not an HTML error page).

---

## Still failing?

- Confirm **Edge Functions** list shows `import-chord-url` with a recent **Deployed** time.
- Confirm the app `.env` / production build uses the same project:  
  `VITE_SUPABASE_URL=https://gkjwgoxxkcuqbxfegrgq.supabase.co`
- Hard-refresh the app and sign in again, then retry **Import URL**.