# Host Gospel Setlist for free

The app is a static **Vite** build (`dist/`). Supabase stays on [supabase.com](https://supabase.com) (free tier). You only host HTML/JS/CSS.

## Recommended: Cloudflare Pages (free)

| Item | Value |
|------|--------|
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | 20+ (set `NODE_VERSION=20` in env if needed) |

### Option A — Private GitHub + Cloudflare Pages (recommended)

#### 1. Push the app to a **private** GitHub repo

`.env` is gitignored — secrets stay off GitHub. You will add them in Cloudflare only.

```bash
cd test-setlist
git init
git add .
git commit -m "chore: initial Gospel Setlist app"

# GitHub CLI (install: brew install gh; gh auth login)
gh repo create gospel-setlist --private --source=. --remote=origin --push
```

Without `gh`, create an empty **private** repo on github.com, then:

```bash
git remote add origin git@github.com:YOUR_USER/gospel-setlist.git
git branch -M main
git push -u origin main
```

#### 2. Connect Cloudflare to GitHub (private repos)

1. [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. **GitHub** → authorize Cloudflare → install the app.
3. Choose **All repositories** or **Only select repositories** and pick `gospel-setlist` (private is fine).
4. **Set up builds** — pick **one** deploy style:

   **Classic Pages (simplest)** — leave **Deploy command** empty; Cloudflare publishes `dist` only:
   - Production branch: `main`
   - Build command: `npm run build`
   - Build output: `dist`
   - Add a `public/_redirects` file with `/* /index.html 200` for client-side routing (not needed if you use Workers deploy below).

   **Workers + static assets** (what Wrangler uses) — **do not** ship `public/_redirects` (it conflicts with SPA asset handling and fails with error `100324`). This repo includes `wrangler.jsonc` with `not_found_handling: "single-page-application"`.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Build output: `dist` (still set for caching; Wrangler reads assets from `wrangler.jsonc`)

#### 3. Build environment variables (required)

Cloudflare project → **Settings** → **Environment variables** → **Production** (and **Preview** if you want PR previews):

| Name | Value |
|------|--------|
| `VITE_SUPABASE_URL` | `https://gkjwgoxxkcuqbxfegrgq.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | your anon / publishable key |

Optional: **Variables and secrets** → set `NODE_VERSION` = `20`.

**Redeploy** after saving env vars (**Deployments** → ⋮ → **Retry deployment**).

#### 4. Supabase Auth URLs

Use your Pages URL, e.g. `https://gospel-setlist.pages.dev`:

- **Site URL** → that URL  
- **Redirect URLs** → `https://gospel-setlist.pages.dev/**`

---

### Option A (legacy) — Connect Git (public or private)

1. Push `test-setlist` to **GitHub** or **GitLab**.
2. [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the repo; root directory `/` (or `test-setlist` if monorepo).
4. **Environment variables** (Production + Preview):

   | Name | Value |
   |------|--------|
   | `VITE_SUPABASE_URL` | `https://gkjwgoxxkcuqbxfegrgq.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | your publishable/anon key |

5. **Save and deploy**. You get a URL like `https://gospel-setlist.pages.dev`.

### Option B — Upload `dist` (no Git)

```bash
cd test-setlist
# set .env locally first — Vite bakes these into the build
npm ci
npm run build
```

Cloudflare → **Pages** → **Create** → **Direct Upload** → drag the `dist` folder.

> Direct upload does not auto-rebuild; repeat when you change code.

---

## Supabase after you have a public URL

In [Supabase](https://supabase.com/dashboard) → your project → **Authentication** → **URL configuration**:

| Field | Example |
|--------|---------|
| **Site URL** | `https://gospel-setlist.pages.dev` |
| **Redirect URLs** | `https://gospel-setlist.pages.dev/**` |

Add `http://localhost:5173/**` for local dev if it is not already there.

**Edge Functions** live on Supabase, not on Pages. CLI deploy uses a token only (no Keychain): [SUPABASE_CLI_DEPLOY.md](./SUPABASE_CLI_DEPLOY.md).

```bash
cp .env.supabase.example .env.supabase   # once: paste sbp_… token
npm run deploy:supabase-fn -- admin-users
npm run deploy:import-chord-url
```

**No CLI?** See [SUPABASE_DASHBOARD_ADMIN_USERS.md](./SUPABASE_DASHBOARD_ADMIN_USERS.md) and [SUPABASE_DASHBOARD_IMPORT_CHORD_URL.md](./SUPABASE_DASHBOARD_IMPORT_CHORD_URL.md).

---

## Other free hosts (same idea)

### Vercel

1. Import repo at [vercel.com](https://vercel.com).
2. Framework preset: **Vite**.
3. Add `VITE_SUPABASE_*` env vars.
4. `vercel.json` in repo handles SPA rewrites (included).

### Netlify

1. Import repo at [netlify.com](https://netlify.com).
2. Build: `npm run build`, publish: `dist`.
3. `public/_redirects` handles SPA routes.

---

## Custom domain (still free on Cloudflare)

Cloudflare Pages → your project → **Custom domains** → add `setlist.yourdomain.com` (DNS on Cloudflare).

Update Supabase **Site URL** and **Redirect URLs** to match.

---

## Updates not showing on phones?

The app is a **PWA** (service worker). After deploying a new build:

1. Ship this repo’s `public/_headers` (copied to `dist/`) so `index.html` and `sw.js` are not cached by the CDN.
2. Users normally get updates on the next visit or when switching back to the tab; a one-time **clear site data** / reinstall fixes a stuck old worker.

---

## Security notes

- Only put **`VITE_SUPABASE_ANON_KEY`** in the host’s build env (public in the browser by design).
- Never add **service_role** to Pages/Vercel/Netlify.
- PWA + HTTPS: Cloudflare provides TLS automatically.

---

## Checklist

- [ ] `npm run build` succeeds locally
- [ ] Cloudflare (or other) deploy with `VITE_SUPABASE_*`
- [ ] Supabase Auth Site URL + Redirect URLs include production URL
- [ ] Sign in / sign up works on production
- [ ] `admin-users` Edge Function deployed (optional, for **Users** admin page)