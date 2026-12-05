# EventWise — Migration Plan: React + Vite → Next.js

**Status:** ✅ Complete. Steps M1–M8 are done and merged into `main`.
**Original version:** saved as Git tag `vite-version` (Steps 1–10 of PLAN.md).
**Reason:** the MIS 325 professor recommends building locally with **Next.js and mock data**, then connecting **Supabase** and **Vercel** after Thanksgiving.

## Decisions (approved)

1. **Mock data saved in the browser**, so changes survive a page refresh.
2. **2–3 realistic sample events** load on first visit, plus a **Reset demo data** button.
3. The author's name stays in the README.
4. Keep every existing feature, style and behavior.
5. No merge into `main`, no push to GitHub, no Supabase and no Vercel deployment without approval.

## What stays the same vs. what changes

| Stays the same | Changes |
|---|---|
| All styling (`styles.css` moves over unchanged) | Navigation: React Router → Next.js file-based pages |
| All components and their look | Links (`<Link to>` → `<Link href>`) and page navigation functions |
| All 4 features, the Overview tab, Export/Import | Data: `localStorage` → **mock data layer**, ready for Supabase |
| `utils.js` (money, dates, summaries) | Vite setup files are removed |
| The Git history | React 18 → 19 (required by current Next.js) |

## Technology after the migration

| Part | Before | After |
|---|---|---|
| Framework | React 18 + Vite | **Next.js (App Router)** + React 19 |
| Language | JavaScript | JavaScript |
| Navigation | React Router | Folders under `src/app/` |
| Styling | Plain CSS | Same CSS, as `src/app/globals.css` |
| Data | `localStorage` | **Mock data now** → **Supabase later** |
| Hosting | Vercel + `vercel.json` | Vercel (Next.js needs no extra setup) |

## Page mapping

| Page | Before | After |
|---|---|---|
| My Events | `pages/HomePage.jsx` | `src/app/page.jsx` |
| Create Event | route in `App.jsx` | `src/app/events/new/page.jsx` |
| Event Dashboard | `pages/EventDashboard.jsx` | `src/app/events/[id]/page.jsx` |
| Edit Event | route in `App.jsx` | `src/app/events/[id]/edit/page.jsx` |
| Not Found | `pages/NotFoundPage.jsx` | `src/app/not-found.jsx` |
| Header, footer, skip link | `App.jsx` | `src/app/layout.jsx` |

The page components themselves move from `src/pages/` to `src/views/`, because Next.js treats a folder named `pages/` as its older routing system. Each `src/app/.../page.jsx` file is a short wrapper that shows the matching view.

**Removed** (Next.js handles their job): `index.html`, `main.jsx`, `App.jsx`, `vite.config.js`, `vercel.json`, `ScrollToTop.jsx`.

## Mock data layer

- `src/lib/mockData.js` holds the sample events, each with expenses, guests, tasks and risks.
- `src/lib/data.js` is the **only** file that reads or writes data. It keeps the same functions as `storage.js` (`getEvents`, `createEvent`, `addItem`, …), but they become **async**, the way a real database works.
- **Mock version:** starts from the samples and saves changes in the browser. **Reset demo data** restores the samples.
- **Later:** only `data.js` is rewritten for Supabase. Pages and components don't change.
- Pages load data after they appear in the browser and show a short "Loading…" state. The browser's storage doesn't exist while Next.js prepares a page on the server, and Supabase data will load the same way.

## Steps

| # | Step | Result |
|---|---|---|
| M1 | Tag `vite-version`, create the branch, install Next.js and remove the Vite setup | A Next.js app runs on `localhost:3000` |
| M2 | Move styles; shared layout with header, footer ("Made for MIS325") and skip link | Layout looks identical |
| M3 | Mock data layer and sample events; rerun the data tests | Data works with sample events |
| M4 | My Events and the Create/Edit form | List, create, edit and delete events |
| M5 | Event Dashboard and all four tabs | Every feature works |
| M6 | Export/Import plus Reset demo data | Backup works with mock data |
| M7 | Full retest (Step 9 checklist) and a Next.js production build | Same results as Step 9 |
| M8 | Update the README and PLAN.md; merge into `main` only after approval | Ready for after Thanksgiving |

Each step is tested and then waits for approval before the next one.

## Results

| # | Done | Notes |
|---|---|---|
| M1 | ✅ | Next.js 16 + React 19; `src/pages` renamed to `src/views` (Next.js reserves `pages/`) |
| M2 | ✅ | Styles unchanged; home page writes its full title (the title template only applies to subfolders) |
| M3 | ✅ | 3 sample events with dates counted from today; 20 data checks pass |
| M4 | ✅ | Loading, "not found" and error states added; the Step 9 "+ New Event" fix still works |
| M5 | ✅ | One `save()` helper for all tab changes; tabs switch with `history.replaceState`, so the tab title and scroll position stay put |
| M6 | ✅ | Reset demo data added; old Vite backups still import |
| M7 | ✅ | Full retest on the production build matches Step 9; fixed the Import wording when there are no events |
| M8 | ✅ | README, PLAN.md and this file updated |

## Connecting Supabase later (after Thanksgiving)

> ✅ **Done (S1–S6).** The final design adds a `user_settings` table, explicit column-level
> grants and two all-or-nothing functions; see `README.md` ("Setting up Supabase", "Security")
> and `supabase/SECURITY_VERIFICATION.md`. The original outline below is kept for reference.

| Table | Main columns |
|---|---|
| `events` | id, name, date, location, budget, description, created_at |
| `expenses` | id, event_id, description, category, amount, date |
| `guests` | id, event_id, name, email, phone, party_size, rsvp |
| `tasks` | id, event_id, title, due_date, priority, done |
| `risks` | id, event_id, description, likelihood, impact, backup_plan |

Each `event_id` links to `events`, and deleting an event deletes its items.

1. Create a Supabase project (the student signs up on supabase.com), then run the SQL that creates the tables.
2. Put `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`. This file is never uploaded. Add the same two values in Vercel's settings.
3. Install `@supabase/supabase-js` and rewrite only `src/lib/data.js`, translating names like `party_size` ↔ `partySize`.
4. Decide who can see the data:
   - **Recommended:** Supabase login plus Row Level Security, so each user sees only their own events.
   - **Demo only:** no login, but anyone with the link could change everything.
5. Export keeps working; Import would add the events to the database.
6. Push to GitHub, import the repo into Vercel and add the two keys.
