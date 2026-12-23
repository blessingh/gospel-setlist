# Deploy `import-chord-url` (Import from chord page URL)

The **Import URL** button calls the Supabase Edge Function **`import-chord-url`**.

Project ref: **`gkjwgoxxkcuqbxfegrgq`**  
Function URL (after deploy):  
`https://gkjwgoxxkcuqbxfegrgq.supabase.co/functions/v1/import-chord-url`

Supported sites: **tamilchristiansongs.in**, **thegodsmusic.com** (`/chords/…`), **worshipalldays.com** (song post URLs), **worshiptogether.com** (`/songs/…/`)

---

## Deploy via Supabase Dashboard (step by step)

### 1. Open Edge Functions

Go to:  
[https://supabase.com/dashboard/project/gkjwgoxxkcuqbxfegrgq/functions](https://supabase.com/dashboard/project/gkjwgoxxkcuqbxfegrgq/functions)

### 2. Create or open the function

- If **`import-chord-url`** is **not** listed: click **Deploy a new function** → **Via editor** (or **Create function**).
- If it **already** exists: click **`import-chord-url`** to open the editor.

Function name must be exactly: **`import-chord-url`**

### 3. Add all source files (9 files)

The Dashboard editor is **multi-file**. You need **`index.ts`** plus a **`_shared`** folder with **seven** helpers.

In your local repo, paths are under `test-setlist/supabase/functions/import-chord-url/`:

| Create this path in the Dashboard editor | Copy contents from your repo file |
|------------------------------------------|-----------------------------------|
| `index.ts` | `import-chord-url/index.ts` |
| `_shared/chordLineFromSpans.ts` | `import-chord-url/_shared/chordLineFromSpans.ts` |
| `_shared/htmlEntities.ts` | `import-chord-url/_shared/htmlEntities.ts` |
| `_shared/importChordTokens.ts` | `import-chord-url/_shared/importChordTokens.ts` |
| `_shared/parseAnchoredChordLine.ts` | `import-chord-url/_shared/parseAnchoredChordLine.ts` |
| `_shared/finalizeImportChart.ts` | `import-chord-url/_shared/finalizeImportChart.ts` |
| `_shared/chordImportRouter.ts` | `import-chord-url/_shared/chordImportRouter.ts` |
| `_shared/allowedImportUrl.ts` | `import-chord-url/_shared/allowedImportUrl.ts` |
| `_shared/normalizeImportKey.ts` | `import-chord-url/_shared/normalizeImportKey.ts` |
| `_shared/godsMusicFromHtml.ts` | `import-chord-url/_shared/godsMusicFromHtml.ts` |
| `_shared/tamilChristianSongsFromHtml.ts` | `import-chord-url/_shared/tamilChristianSongsFromHtml.ts` |
| `_shared/worshipAllDaysFromHtml.ts` | `import-chord-url/_shared/worshipAllDaysFromHtml.ts` |
| `_shared/worshipTogetherFromHtml.ts` | `import-chord-url/_shared/worshipTogetherFromHtml.ts` |

**How to add files in the editor**

1. Open `index.ts` — select all, delete, paste from repo `index.ts`, save.
2. Click **+ New file** (or **Add file**).
3. Name the file `_shared/chordLineFromSpans.ts` (include the `_shared/` prefix if the UI asks for a path).
4. Paste the matching repo file. Repeat for the other **four** `_shared` files (including **`normalizeImportKey.ts`**).

If the UI only allows flat names (no folders), create a folder **`_shared`** first, then add each file inside it.

### 4. Deploy

Click **Deploy** (top right). Wait until status shows a successful deploy / updated timestamp.

### 5. Turn off JWT verification (recommended)

1. Open **`import-chord-url`** → **Details** or **Settings**.
2. Set **Verify JWT** to **Off**  
   (The app still requires sign-in; this function only fetches public chord pages.)

### 6. Test with curl

Use your **anon** key from **Project Settings → API**:

```bash
curl -sS -X POST \
  'https://gkjwgoxxkcuqbxfegrgq.supabase.co/functions/v1/import-chord-url' \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "apikey: YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://thegodsmusic.com/chords/magilvom-magilvom-keyboard-chords/"}' \
  | head -c 500
```

You should see JSON with `key`, `titleEn`, and `rawChart` — not an HTML error page.

Test tamilchristiansongs (minor key **Bm** — should **not** return `"key":"C"`):

```bash
  -d '{"url":"https://tamilchristiansongs.in/chords/oru-magimayin-megam/"}'
```

Expect JSON containing `"key":"Bm"`.

### 7. Use the app

Hard-refresh Gospel Setlist, sign in, **Songs → Add song → Import URL**, paste either site’s chord link.

---

## Option — Supabase CLI (faster updates)

Uses a token only — **no** `supabase login` / Keychain. See **[SUPABASE_CLI_DEPLOY.md](./SUPABASE_CLI_DEPLOY.md)**.

```bash
cd test-setlist
cp .env.supabase.example .env.supabase   # paste sbp_… token once
npm run deploy:import-chord-url
```

---

## Troubleshooting

| Symptom | What to check |
|--------|----------------|
| “Failed to send a request to the Edge Function” | Function missing or not deployed; repeat steps 2–4. |
| “This host is not supported…” | Old deploy — redeploy with the files above (includes thegodsmusic.com). |
| “Could not find chord chart…” | URL must be a `/chords/…` page, not lyrics-only. |
| App still fails | Same Supabase project as `.env`: `VITE_SUPABASE_URL=https://gkjwgoxxkcuqbxfegrgq.supabase.co` |

---

## File tree (reference)

```text
import-chord-url/
  index.ts
  _shared/
    chordLineFromSpans.ts
    chordImportRouter.ts
    normalizeImportKey.ts
    godsMusicFromHtml.ts
    tamilChristianSongsFromHtml.ts
```