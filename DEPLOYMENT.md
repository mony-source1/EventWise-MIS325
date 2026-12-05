# EventWise – Vercel Deployment Checklist

Follow these steps in order. Nothing here needs code changes.

## Before deploying

- [ ] `main` contains the Supabase version and is pushed to GitHub (`mony-source1/EventWise-MIS325`).
- [ ] `supabase/verify_readonly.sql` shows **33/33 PASS** in the live Supabase project.
- [ ] You know your Supabase **Project URL** and **Publishable key** (`sb_publishable_…`).
      Never use the secret / service_role key.

## 1. Create the Vercel project

1. Sign in at **vercel.com** with GitHub → **Add New… → Project**.
2. **Import** `EventWise-MIS325`. Vercel detects **Next.js** automatically – keep the default
   build command (`next build`), output and root directory.

## 2. Add the three settings (before the first deploy)

**Settings → Environment Variables** (apply to Production and Preview):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_DATA_SOURCE` | `supabase` |
| `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | your Publishable key |

These are built into the site, so after changing any of them you must **Redeploy**.
If `NEXT_PUBLIC_DATA_SOURCE` is missing, the site quietly runs in **mock mode**
(no sign-in, data only in each visitor's browser).

## 3. Deploy

Click **Deploy** and wait for "Ready". Note the address, e.g. `https://eventwise-mis325.vercel.app`.

## 4. Point Supabase sign-in at the live site

Supabase → **Authentication → URL Configuration**:

- **Site URL:** the Vercel address (e.g. `https://eventwise-mis325.vercel.app`)
- **Redirect URLs:** add `https://eventwise-mis325.vercel.app/**`
  and keep `http://localhost:3000/**` for local development.

Without this, confirmation emails would send new users back to `localhost`.

## 5. Smoke test the live site

- [ ] Opening the site shows the **Sign in** page (not My Events) → Supabase mode is on.
- [ ] Account A signs in and sees its events (e.g. Wedding Celebration).
- [ ] Account B cannot open account A's event link ("Event not found").
- [ ] **Sign out** returns to the sign-in page.
- [ ] Optional: create one new account; the confirmation email links back to the Vercel address.
- [ ] The footer shows **"Made for MIS325"**.

## 6. Finish

- [ ] Put the live address in `README.md` ("Live site").
- [ ] Submit the GitHub URL / live URL as required.

## Good to know

- **Free Supabase projects pause after about a week without activity.** Open the app (or the
  Supabase dashboard) before it is graded; a paused project can be restored from the dashboard.
- **Email limits:** Supabase's built-in email service sends only a few emails per hour – fine for a
  class demo, not for many sign-ups at once.
- **Preview deployments** get different addresses; sign-up confirmation links only work on addresses
  listed in Supabase's Redirect URLs.
