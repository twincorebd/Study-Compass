# Online accounts with Supabase

Study Compass works without a server: accounts and progress stay in each browser.
Connect a free Supabase project and the accounts people create go online instead:

- Sign up, log in and "Forgot password?" use **Supabase Auth**. Supabase sends real
  confirmation and password-reset emails, so the local mail catcher isn't needed for these accounts.
- Each account's subjects, work, quizzes, points and settings are saved to the database, so
  the same login works on any device, such as your laptop.
- A parent links to their child with the child's email **and a family code** that the child sees in
  Settings, so a stranger who knows a child's email can't link to them.

The demo profiles (Ava and Mia) and any account made earlier in this browser still work as
before, stored locally.

## Setup (about 10 minutes)

1. **Create a project.** Sign up at [supabase.com](https://supabase.com) and click **New project**.
   The free plan is enough. Pick a region near you and save the database password somewhere safe
   (the app doesn't need it).
2. **Create the tables.** In the project, open **SQL Editor**, then **New query**. Paste the whole
   contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. It should end with
   "Success. No rows returned".
3. **Allow the app's addresses.** Open **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:5173`
   - **Redirect URLs:** add `http://localhost:5173/**`. If you open the app from other devices
     on your network, also add your PC's address, for example `http://192.168.1.20:5173/**`.
4. **Copy the keys.** Open **Project Settings → API Keys** (or **Data API**) and copy:
   - the **Project URL**
   - the **publishable** key (`sb_publishable_…`), or on older projects the **anon public** key.

   Put them in the project's `.env` file:

   ```
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   These two values are meant to be public: they end up in the web page, and the database's Row
   Level Security keeps each family's data private. **Never** put the `secret` or `service_role`
   key in `.env`, the code or the browser.
5. **Restart the dev server** (`npm run dev`, or `npm run dev:lan` for other devices). The log-in
   page footer now says accounts are saved in the cloud.

## Emails

- New accounts must confirm their email before logging in. For quick testing you can turn this off
  under **Authentication → Sign In / Providers → Email → Confirm email**.
- Supabase's built-in email service only sends a few emails per hour and is meant for testing. For
  real use, add your own SMTP server under **Authentication → Emails → SMTP Settings**.
- By default, reset and confirmation links must be opened **in the same browser** where they were
  requested. To make them work in any browser, edit the templates under
  **Authentication → Emails**:
  - **Reset password:** link to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`
  - **Confirm sign up:** link to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`

## How it fits together

| Piece | Where |
| --- | --- |
| Tables, sign-up trigger, security rules | `supabase/schema.sql` |
| Supabase client and error messages | `src/lib/supabase.ts` |
| Splitting app data into per-account documents and back | `src/state/cloud.ts` |
| Loading after log-in, saving changes, logging out | `src/state/store.tsx` |
| Loading, error and "choose a new password" screens | `src/pages/CloudAccount.tsx` |

- `profiles`: one row per account (role, name, email, grade, linked child, family code). It's made
  by a trigger when someone signs up, and the browser can only read it, so nobody can change their
  role or link themselves to another child.
- `app_data`: one JSON document per account. A student reads and writes their own; a linked parent
  can also read and write their child's.
- Changes save about a second after you make them. When two devices edit the same account at once,
  the last save wins; coming back to a tab reloads the latest data if nothing is waiting to save.

## Limits

- A parent can't set a new password for their child: that needs the secret key, which must never
  be in the browser. The child uses "Forgot password?" instead.
- To delete an account, remove the user under **Authentication → Users**; their data is deleted
  with it.
