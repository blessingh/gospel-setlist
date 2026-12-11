# Deploy `admin-users` without the Supabase CLI

Use the [Supabase Dashboard](https://supabase.com/dashboard/project/gkjwgoxxkcuqbxfegrgq) when `npx supabase functions deploy` does not work on your machine.

## A — Update the function in the Dashboard (full app support)

1. Open **Project** → **Edge Functions** (left sidebar).
2. If **`admin-users`** already exists → click it → **Edit** / **Code** tab.  
   If not → **Create a new function** → name exactly: `admin-users`.
3. **Delete** whatever is in the editor and **paste the full contents** of this file from your repo:  
   `supabase/functions/admin-users/index.ts`
4. Click **Deploy** (or **Save** then **Deploy**).
5. Under function **Details** / **Settings**, confirm:
   - **Verify JWT**: **On** (recommended; the app sends the signed-in user’s token).
   - Secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are **injected automatically** on hosted Supabase — you do not add them manually.

**Test:** Sign in to Gospel Setlist as an **admin** → **Users**. The list should load (no “Unknown action”).

**Function URL (for reference):**  
`https://gkjwgoxxkcuqbxfegrgq.supabase.co/functions/v1/admin-users`

---

## B — Reset a **team** password only (no deploy)

If you only need to change a shared login like `cog-pudur` and cannot deploy yet:

1. Dashboard → **Authentication** → **Users**.
2. Find the user whose email looks like  
   `cog-pudur@login.gospel-setlist.app`  
   (or search by the UUID from **Users** in the app if you know it).
3. Open the user → **Send password recovery** or **Reset password** (wording varies) / set a new password in the user detail panel.
4. Share the new password with the team.

Personal accounts with a real email should use **Profile** in the app, not this flow.

---

## C — Optional: deploy from GitHub (no local CLI)

1. Dashboard → **Project Settings** → **Integrations** → connect **GitHub**.
2. Point at repo `gospel-setlist`, branch `main`.
3. Set the functions path to `supabase/functions` if prompted.
4. Redeploy **admin-users** from the Edge Functions UI after each change to `index.ts`.

---

## What still works **without** redeploying `admin-users`

| Feature | Without new deploy |
|--------|---------------------|
| Sign in (email / username) | Yes (after SQL migration `010`) |
| List / create churches | Yes (direct Supabase + RLS) |
| User ↔ church membership edits | Yes (direct Supabase + RLS) |
| List users / create user / roles / delete | Needs current `admin-users` deploy |
| Admin **Password** button for team logins | Needs deploy with `setPassword` action |

After pasting the latest `index.ts`, redeploy once and retry **Users** → **Password** on a team row.