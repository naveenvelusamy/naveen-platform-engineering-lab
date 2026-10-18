# Learning lab Google login and saved progress

Branch: `feat/learning-lab-google-login`.

## Scope and behavior

Only `/topics/python-setup` requires sign-in. `/` and `/engineering-work` stay public.
Google is the sign-in provider, through Supabase Auth. Sessions use server-managed
HTTP-only cookies; authenticated pages, API responses, and session refreshes are
private and non-cacheable. Proxy refreshes sessions only on lab/auth/progress paths;
the protected page and write endpoint also verify the user with `getUser()`.

Completion, passed quizzes, and exercise reviews are stored per Supabase user ID.
The server derives the owner ID from the verified session, never a client-supplied
owner. A separate account header must match that verified ID, preventing a stale
tab from writing under a different account after a cross-tab login switch. Database row-level security independently restricts access to the owner.
Editor code, predictions, output, and program input are not uploaded or persisted.
The lab resumes at the first unfinished beginner lesson when opened again.

Writes change one item at a time rather than replacing a complete snapshot. This
avoids one device erasing unrelated completion recorded on another. Same-item
changes use the last successful write. Cross-device updates are visible after a
reload; there is no live subscription. Checks/unchecks are serialized, and failed
writes remain queued for retry. The account panel shows saving, saved, and failure
states. Reconnecting retries automatically; Retry saving is also available.
Pending writes trigger the browser's normal leave-page warning. Unsaved changes
are not recoverable after leaving/reloading; the queue is kept in memory.

If loading existing progress fails, the editor does not open with an empty record;
a retry screen is shown. Stable lesson/exercise IDs from the existing curriculum
are retained. The old version kept progress only in React state, so there is no
previously persisted record to import after a reload. No migration claims are made
for that former in-memory state.

## Required project setup

This change does not create a Supabase project, Google OAuth application, or deploy
anything. Live authentication and persistence require these steps:

1. Create/select a Supabase project. From its Connect dialog, obtain the project URL
   and publishable key. Do not use a secret/service-role key for this application.
2. Run `supabase/migrations/202610180001_learning_progress.sql` in the project's SQL
   editor, or apply it with your normal Supabase migration workflow. It creates the
   table, owner-only select/insert/update/delete policies, and foreign-key cleanup.
3. Configure a Google OAuth web application in Google Auth Platform. Set up the
   consent screen/audience and only the standard `openid`, email, and profile scopes.
   While the Google app is in testing, add the Google accounts that may test login.
4. In Google, set the authorized redirect URI to the Supabase project's callback,
   normally `https://<project-ref>.supabase.co/auth/v1/callback`. This is distinct from
   this site's callback. Add your site origin under authorized JavaScript origins.
5. Enable the Google provider in Supabase Auth and enter the Google client ID and
   client secret there. Disable other sign-in providers if this project is dedicated
   to Google-only learning access. No Google client secret is needed in this repo.
6. In Supabase Auth URL Configuration, allow the exact app callback URL:
   `http://localhost:3000/learning/auth/callback` locally and
   `https://<your-domain>/learning/auth/callback` in production. Configure the site URL
   too. Avoid broad production redirect wildcards.
7. Copy `.env.example` to `.env.local` and fill in:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
   SITE_URL=http://localhost:3000
   ```

   `SITE_URL` must match the browser origin exactly, including port. For the earlier
   port-3001 preview use `http://localhost:3001` and allow its callback as well. Use
   HTTPS for the production origin. Do not mix localhost and 127.0.0.1 during login.
8. Set the same variables in the hosting environment before building, then restart
   the app. Public Supabase variables can be inlined at build time. Do not commit
   `.env.local`; `.env.example` contains placeholders only.

Without configuration, the public site still builds and opens; the lab redirects
to a sign-in setup notice rather than bypassing authentication.

The current Azure pipeline builds Next.js, so configure these variables in the
actual runtime/hosting environment as well as the production build. Authentication
requires a Next.js server runtime; a static-only export cannot run these handlers.

References: [Supabase Google login](https://supabase.com/docs/guides/auth/social-login/auth-google),
[server-side sessions](https://supabase.com/docs/guides/auth/server-side/creating-a-client),
[row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Verification

- `npm test`: 14 tests pass, including progress validation, stable restored IDs,
  serialized writes, offline retry, check/uncheck ordering, origin checks, and OAuth
  origin validation, cross-account tab binding, alongside all curriculum/runtime tests.
- `npm run lint` and `npx tsc --noEmit`: pass.
- `npm run build -- --webpack`: passes without production credentials. Lab/login/API
  routes are dynamic, while portfolio pages remain static.
- Local production HTTP tests with placeholder auth configuration: portfolio routes
  return 200, signed-out lab returns 307 to login, login renders the Google button,
  unsigned progress writes return 401, missing/foreign-origin writes return 403,
  and a denied OAuth callback returns 303 to the sign-in error screen. Protected
  responses carry no-store headers. These tests do not pretend to sign in a user.
- Live Google sign-in, session refresh, two-account data isolation, and real database
  round trips remain untested until real project configuration and migration exist.
- No browser is connected for interactive/visual QA. No merge, deployment, or push
  of this new branch has been performed.

The dependency install reported eight high-severity audit findings in existing
Next.js/tooling/image packages. Supabase packages were not flagged. These need a
separate dependency update/review; no automatic major upgrade was applied here.

## Live acceptance checks after setup

1. Open the portfolio signed out; follow the lab link and authenticate with Google.
2. Pass a quiz, review an exercise, complete a lesson, and wait for Saved status.
3. Reload, sign out/in, and use a second browser/device; confirm the same records.
4. Sign in as another Google user; confirm progress starts separately. In database
   integration tests, verify user A cannot read or change user B's rows, including
   direct API calls with a valid user-A token.
5. Interrupt the network, change a checkbox, confirm unsaved status, restore the
   connection/retry, and confirm the final checkbox value survives reload.
6. Verify expired/revoked sessions cannot write, refresh succeeds for valid sessions,
   denied Google consent returns to the login error screen, and sign-out closes lab
   access while leaving the portfolio public.
