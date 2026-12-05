# EventWise

**An event planning assistant for small and medium-sized events.**

EventWise keeps an event's budget, guest list, planning tasks and risks in one place, so a club social, a workshop, a birthday party or a fundraiser stays organized from start to finish.

> Final project for **MIS 325**, Washington State University.
> Author: Amani Hamzah Ghunaim

**Live site:** [event-wise-mis-325.vercel.app](https://event-wise-mis-325.vercel.app)

**Current stage:** Next.js app with **Supabase** sign-in and a real database. Every user has a private account; Row Level Security in the database makes sure each person can only see and change their own events. A **mock mode** (sample data saved in the browser, no sign-in) is still available for offline demos.

---

## Features

### 1. Event Management
- Create an event with a **name, date, location and estimated budget** (plus an optional description).
- See all events on **My Events** as cards with a calendar date badge, a countdown ("In 12 days"), budget progress, guests attending and tasks done.
- **Edit** or **delete** an event. Deleting asks for confirmation first.

### 2. Budget Tracking
- Add expenses with a description, category, amount and date.
- See the **estimated budget, total spent and remaining** amount, with a red **over-budget warning**.
- **Spending by category** shown as simple colored bars.

### 3. Guest Management
- Add guests with name, optional email and phone, and **party size**.
- Track **RSVP** responses (Pending, Yes, No, Maybe), **filter** by RSVP, and see the number of **people attending**.

### 4. Task and Risk Management
- A **task checklist** with due dates and priorities; overdue tasks are flagged in red.
- A **risk list** with likelihood, impact and a **backup plan**; risks without a plan are highlighted.

### Also included
- **Accounts:** sign in or create an account (email + password, email confirmation). Each account gets **3 sample events once**, the first time it signs in.
- **Overview tab** for each event: summary cards, a "Needs attention" list and the next tasks coming up.
- **Backup panel:** **Export** all your events to a `.json` file, **Import** them back, or **Reset demo data**. Each asks before replacing anything, and Import/Reset are all-or-nothing.
- **Responsive design** (desktop, tablet, phone) and **accessibility** (labels, keyboard support, visible focus, "Skip to main content").

---

## Technology

| Part | Choice | Why |
|---|---|---|
| Framework | [Next.js](https://nextjs.org/) 16 (App Router) | Each page is a folder in `src/app`; deploys easily to Vercel |
| User interface | [React](https://react.dev/) 19 | Pages built from small, reusable components |
| Language | JavaScript | Beginner-friendly |
| Styling | Plain CSS (`src/app/globals.css`) | One file with color variables |
| Sign-in | [Supabase Auth](https://supabase.com/docs/guides/auth) | Email + password with email confirmation |
| Database | [Supabase](https://supabase.com/) (PostgreSQL 17) | Real database with Row Level Security |
| Hosting | [Vercel](https://vercel.com/) | Free hosting that deploys from GitHub |

**No external APIs, payment systems, vendor booking or AI features**, by design.

---

## Two data modes

The setting `NEXT_PUBLIC_DATA_SOURCE` chooses where data lives:

| Value | Mode | Data saved in | Sign-in |
|---|---|---|---|
| `supabase` | **Supabase mode** (used for the live site) | Your Supabase account | Required |
| empty / anything else | **Mock mode** | This browser only (`localStorage`) | None |

Both modes have exactly the same features and screens; only `src/lib/data.js` decides which data layer is used.

---

## Running it on your computer

You need [Node.js](https://nodejs.org/) version 20.9 or newer.

```bash
# 1. Install the packages (first time only)
npm install

# 2. Create your settings file from the template
#    (Windows: copy .env.example .env.local)
cp .env.example .env.local

# 3. Fill in .env.local (see the table below), then start the app at http://localhost:3000
npm run dev

# Optional: production build, and run it
npm run build
npm run start
```

**Settings in `.env.local`** (this file is ignored by Git and never uploaded):

| Setting | Value |
|---|---|
| `NEXT_PUBLIC_DATA_SOURCE` | `supabase`, or leave empty for mock mode |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → **Publishable** key (`sb_publishable_…`) |

> ⚠️ Never use the **secret** / **service_role** key anywhere in this app. The URL and publishable key are designed to be public; Row Level Security is what protects the data.
> After changing `.env.local`, restart `npm run dev` (Next.js reads it only at start-up).

---

## Setting up Supabase (new project)

1. Create a Supabase project with: **Enable Data API: ON**, **automatic grants on new tables: OFF**, **automatic RLS: ON**.
2. **SQL Editor →** run [`supabase/schema.sql`](supabase/schema.sql) once (tables, Row Level Security, grants, and the two functions below).
3. **Authentication → Sign In / Providers:** Email **on**, Confirm email **on**, Allow new sign-ups **on**, Anonymous sign-ins **off**. **Passwords:** minimum length **8**.
4. **Authentication → URL Configuration:** Site URL = your app's address (`http://localhost:3000` while developing, your Vercel address when live); add `<address>/**` to Redirect URLs.
5. **SQL Editor →** run [`supabase/verify_readonly.sql`](supabase/verify_readonly.sql): all **36 checks should say PASS**.

**Existing project created before event types?** (The live EventWise database already has it: see below.) Export a backup in the app, then run [`supabase/migrate_add_event_type.sql`](supabase/migrate_add_event_type.sql) (adds `events.event_type`, default `Other`; no existing row is changed), then `verify_readonly.sql`. [`supabase/rollback_event_type.sql`](supabase/rollback_event_type.sql) undoes it (the chosen event types are lost; nothing else is).

### Database design

| Table | Holds | Linked to |
|---|---|---|
| `events` | name, date, location, budget, description, event type | the owner's account |
| `expenses`, `guests`, `tasks`, `risks` | the items of one event | their event **and** the same owner |
| `user_settings` | when the sample events were loaded | the owner's account |

| Function | Used for |
|---|---|
| `replace_all_events` | Import and Reset demo data – checks the file first, then replaces the user's events in one all-or-nothing step |
| `initialize_demo_data` | Loads the 3 sample events once per account |

Both functions run **as the signed-in user**, so every security rule still applies.

---

## Security

- **Row Level Security** on all six tables: a user can only read, add, change or delete rows they own.
- **Least-privilege grants:** signed-out visitors have no access at all; signed-in users can only read/delete rows and insert/update the specific columns the forms use. `id`, `user_id` and `created_at` are always set by the database, and items can never be moved to another user's event.
- **Value rules in the database** match the forms (text lengths, RSVP options, party size 1–50, amount > 0, real dates).
- **Verified (latest, 2026-12-05, after the event-type migration):** 36/36 read-only database checks pass. Earlier the same day, before the migration, 33/33 passed. Signed-out and forged-token requests are blocked; a second account cannot open another account's event. Details: [`supabase/SECURITY_VERIFICATION.md`](supabase/SECURITY_VERIFICATION.md).
- **Event-type migration: already applied** to the live Supabase database on 2026-12-05. **Do not run `migrate_add_event_type.sql` on it again** (it is only for other projects created before event types).

| File in `supabase/` | Purpose |
|---|---|
| `schema.sql` | Creates everything (run once) |
| `verify_readonly.sql` | 36 read-only security checks – safe to run any time (34–36 need the event-type migration) |
| `migrate_add_event_type.sql` | Adds the event type column to a project created before it existed. **Already applied to the live database – do not run it there again.** |
| `rollback_event_type.sql` | Undoes that migration (the chosen event types are lost) |
| `diagnose_privileges.sql` | Read-only report of grants, functions and event triggers |
| `fix_privileges.sql` | One-time fix for projects created before the 2026-12-05 schema update |
| `verify.sql` | Optional behaviour test as two users; every change is always rolled back |
| `SECURITY_VERIFICATION.md` | Results of the security review |

---

## Deploying to Vercel

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the step-by-step checklist. In short: import the GitHub repository into Vercel, add the three settings above (with `NEXT_PUBLIC_DATA_SOURCE=supabase`), deploy, then put the Vercel address into Supabase's URL Configuration.

---

## Project structure

```
EventWise/
├── package.json · next.config.mjs · jsconfig.json
├── .env.example             # settings template (copy to .env.local)
├── README.md · DEPLOYMENT.md · PLAN.md · MIGRATION_PLAN.md
├── supabase/                # database schema, security checks, verification record
└── src/
    ├── app/                 # PAGES (each folder is a web address)
    │   ├── layout.jsx           # shared layout: header, footer, sign-in protection
    │   ├── globals.css          # all styling
    │   ├── page.jsx             # "/"              My Events
    │   ├── login/page.jsx       # "/login"         Sign in / Create account
    │   ├── not-found.jsx        # wrong addresses
    │   └── events/
    │       ├── new/page.jsx         # "/events/new"       Create event
    │       └── [id]/page.jsx        # "/events/123"       Event dashboard
    │           [id]/edit/page.jsx   # "/events/123/edit"  Edit event
    ├── views/               # what each page shows (+ tabs/ for the dashboard tabs)
    ├── components/          # Header, Footer, EventCard, BackupPanel, AuthProvider,
    │                        # AuthGate, ConfirmButton, Loading, MessageCard, …
    └── lib/
        ├── data.js              # THE one place pages get data from (chooses the mode)
        ├── data.supabase.js     # Supabase data layer
        ├── data.mock.js         # mock data layer (browser storage)
        ├── mockData.js          # the 3 sample events
        ├── config.js            # reads the settings
        ├── supabaseClient.js    # the shared Supabase connection
        ├── authMessages.js      # friendly sign-in messages, safe redirects
        └── utils.js             # money/date formatting, summaries
```

---

## How the app works (short version)

1. **One data file.** Pages call functions in `src/lib/data.js` (`getEvents`, `createEvent`, `addItem`, `exportData`, …). It forwards them to the Supabase or mock version, which have exactly the same functions.
2. **Async, like a real database.** Every data function is `async`; pages show "Loading…" while they wait and friendly messages if something fails.
3. **Sign-in.** `AuthProvider` tracks the signed-in user; `AuthGate` sends signed-out visitors to `/login` and back to the page they wanted afterwards. Right after sign-in, the sample events are loaded once per account.
4. **Saving changes.** On the event dashboard, every change goes through one `save()` helper that waits for the database and then shows the updated event.
5. **Security in the database.** Even if someone bypassed the app, Row Level Security and the grants only let each user reach their own rows.

---

## Testing

- **Automated:** data-layer tests for both modes (including two-user isolation against a simulated database), sign-in helper tests, settings tests, and production builds in both modes.
- **Database:** 36/36 read-only security checks in Supabase after the event-type migration (latest; 33/33 before it). Row counts and budget/expense totals were identical before and after the migration.
- **Manual:** creating events with expenses, guests, tasks and risks; persistence in Supabase; two accounts; direct-link isolation ("Event not found").

---

## Project history

- **Steps 1–10:** built with React + Vite and browser storage (Git tag `vite-version`).
- **Migration M1–M8:** moved to Next.js with mock data, same design and features ([`MIGRATION_PLAN.md`](MIGRATION_PLAN.md)).
- **Supabase S1–S6:** database schema and security, data layer, sign-in, security verification, documentation and deployment preparation.
- **Luxury redesign D1–D4:** ivory, cream and champagne visual identity, event types (Wedding, Graduation, Birthday, Business / Conference, Other) with one photo per type, and restyled sign-in, forms and message screens.

---

## Photo credits

The five event-type photos are from [Pexels](https://www.pexels.com/license/) (free to use; credit given anyway). They are stored in `public/images/` and served by the site itself.

| Event type | Photographer | Photo |
|---|---|---|
| Wedding | Cesar Casanova | [Wedding rings near white flowers](https://www.pexels.com/photo/wedding-rings-near-white-flowers-4753767/) |
| Graduation | Thayná Barsan | [Bouquet and bag during graduation day](https://www.pexels.com/photo/bouquet-and-bag-during-graduation-day-26885104/) |
| Birthday | Cup of Couple | [Cake with a candle](https://www.pexels.com/photo/cake-with-a-candle-8015266/) |
| Business / Conference | Rodrigo Neto | [Table and chairs in an office](https://www.pexels.com/photo/table-and-chairs-in-an-office-22696774/) |
| Other | Soulseeker | [Elegantly set table](https://www.pexels.com/photo/elegantly-set-table-with-cutlery-plates-and-wineglasses-14703680/) |

---

<sub>Made for MIS325</sub>
