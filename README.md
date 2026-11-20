# EventWise

**An event planning assistant for small and medium-sized events.**

EventWise keeps an event's budget, guest list, planning tasks and risks in one place, so a club social, a workshop, a birthday party or a fundraiser stays organized from start to finish.

> Final project for **MIS 325**, Washington State University.
> Author: Amani Hamzah Ghunaim

**Live site:** _coming soon (Vercel deployment is planned after Thanksgiving)_

**Current stage:** built with **Next.js and mock data**, as recommended by the course professor. Connecting **Supabase** (a real database) and **Vercel** (hosting) is planned for after Thanksgiving. See [How Supabase will be connected](#how-supabase-will-be-connected-later).

---

## Features

### 1. Event Management
- Create an event with a **name, date, location and estimated budget** (plus an optional description).
- See all events on **My Events** as cards with a calendar date badge, a countdown ("In 12 days"), budget progress, guests attending and tasks done.
- **Edit** or **delete** an event. Deleting asks for confirmation first.
- Upcoming events are listed first, then past events.

### 2. Budget Tracking
- Add expenses with a description, category, amount and date.
- See the **estimated budget, total spent and remaining** amount at a glance.
- A red **over-budget warning** appears when spending passes the budget.
- **Spending by category** is shown as simple colored bars.

### 3. Guest Management
- Add guests with name, optional email and phone, and **party size**.
- Track **RSVP** responses (Pending, Yes, No, Maybe) with a colored dropdown on each guest.
- **Filter** the list by RSVP, and see the total number of **people attending**, counting party sizes.

### 4. Task and Risk Management
- A **task checklist** with due dates and priorities. Tick a task to mark it done, and overdue tasks are flagged in red.
- A **risk list** with likelihood, impact and a **backup plan** for each risk. Risks without a backup plan are highlighted, and risks can be edited.

### Also included
- **Overview tab** for each event: summary cards, a "Needs attention" list and the next tasks coming up.
- **Sample events**: three realistic demo events load on the first visit, and their dates are always counted from today.
- **Backup panel**: **Export** all events to a `.json` file, **Import** them back, or **Reset demo data** to restore the sample events. Each of these asks before replacing anything.
- **Responsive design**: works on desktop, tablet and phone.
- **Accessibility**: form labels, keyboard support, visible focus outlines and a "Skip to main content" link.

---

## Technology

| Part | Choice | Why |
|---|---|---|
| Framework | [Next.js](https://nextjs.org/) (App Router) | Each page is a folder under `src/app`; builds and hosts easily on Vercel |
| User interface | [React 19](https://react.dev/) | Builds pages from small, reusable components |
| Language | JavaScript | Beginner-friendly; no TypeScript needed |
| Styling | Plain CSS (`src/app/globals.css`) | One file with color variables; no framework to learn |
| Data (now) | **Mock data** saved in the browser (`localStorage`) | No server, database or account needed while building |
| Data (later) | [Supabase](https://supabase.com/) | A real online database, planned after Thanksgiving |
| Hosting (later) | [Vercel](https://vercel.com/) | Free hosting that deploys automatically from GitHub |

**No external APIs, payment systems, vendor booking or AI features**, by design.

### About the mock data
- On the first visit, EventWise loads **3 sample events**:
  - **MIS Student Networking Night:** has an overdue task and a risk with no backup plan.
  - **Resume Review Workshop:** is over budget.
  - **End-of-Semester Club Banquet:** everything is on track.
- Every change is saved **in the user's own browser**, so it survives a page refresh. It doesn't sync between devices, and clearing the browser's site data erases it.
- **Reset demo data** brings the samples back at any time, which is handy before a demo or presentation.

---

## Running it on your computer

You need [Node.js](https://nodejs.org/) version 20.9 or newer.

```bash
# 1. Install the packages (only needed the first time)
npm install

# 2. Start the development server, then open http://localhost:3000
npm run dev

# 3. Optional: build the production version (what Vercel runs)
npm run build

# 4. Optional: run that production build at http://localhost:3000
npm run start
```

---

## Project structure

```
EventWise/
├── package.json             # Project info, scripts and packages
├── next.config.mjs          # Next.js settings
├── jsconfig.json            # Lets code import with "@/..." instead of "../../"
├── PLAN.md                  # Original development plan (Steps 1–10)
├── MIGRATION_PLAN.md        # Plan for moving from React + Vite to Next.js
└── src/
    ├── app/                 # PAGES: each folder is a web address
    │   ├── layout.jsx           # Shared layout: header, footer, skip link, styles
    │   ├── globals.css          # All styling (colors, layout, phone sizes)
    │   ├── icon.svg             # Browser tab icon
    │   ├── page.jsx             # "/"                  My Events
    │   ├── not-found.jsx        # any wrong address    Page not found
    │   └── events/
    │       ├── new/page.jsx         # "/events/new"         Create event
    │       └── [id]/
    │           ├── page.jsx         # "/events/123"         Event dashboard
    │           └── edit/page.jsx    # "/events/123/edit"    Edit event
    ├── views/               # What each page shows
    │   ├── HomePage.jsx, EventFormPage.jsx, EventDashboard.jsx, NotFoundPage.jsx
    │   └── tabs/            # OverviewTab, BudgetTab, GuestsTab, TasksRisksTab
    ├── components/          # Reusable pieces
    │   ├── Header.jsx, Footer.jsx, Logo.jsx, HeroIllustration.jsx
    │   ├── EventCard.jsx    # One event on the My Events page
    │   ├── ProgressBar.jsx  # Colored progress bar
    │   ├── ConfirmButton.jsx# "Delete? Yes / Cancel" button
    │   ├── BackupPanel.jsx  # Export / Import / Reset demo data
    │   ├── Loading.jsx      # "Loading…" spinner card
    │   └── MessageCard.jsx  # "Not found" and error messages
    └── lib/                 # Logic, no screens
        ├── data.js          # THE ONLY FILE THAT READS OR WRITES DATA
        ├── mockData.js      # The 3 sample events
        ├── utils.js         # Money/date formatting, summaries, dropdown lists
        └── usePageTitle.js  # Puts the event's name in the browser tab
```

---

## How the app works (short version)

1. **Data model.** Everything is a list of events. Each event holds its own lists of `expenses`, `guests`, `tasks` and `risks`:
   ```
   Event { id, name, date, location, budget, description,
           expenses[], guests[], tasks[], risks[] }
   ```
2. **One data file.** Pages never touch storage directly. They call functions in `src/lib/data.js`, such as `getEvents()`, `createEvent()`, `addItem()` and `resetDemoData()`.
3. **Async, like a real database.** Every data function is `async`, so pages *wait* for an answer and show "Loading…" meanwhile, exactly as they will with Supabase.
4. **Saving changes.** On the event dashboard, every change goes through one `save()` helper. It waits for `data.js`, shows the updated event and shows an error message if something fails.
5. **Summaries.** Small functions in `src/lib/utils.js` (for example `budgetSummary` and `guestSummary`) calculate the totals shown on cards and the Overview tab.
6. **"use client".** Pages that load data or react to clicks start with `'use client'`, which tells Next.js they run in the browser.

---

## How Supabase will be connected (later)

Because every page goes through `src/lib/data.js`, connecting a real database means **rewriting only that one file**. The pages and components stay the same.

**Planned tables**

| Table | Main columns |
|---|---|
| `events` | id, name, date, location, budget, description, created_at |
| `expenses` | id, event_id, description, category, amount, date |
| `guests` | id, event_id, name, email, phone, party_size, rsvp |
| `tasks` | id, event_id, title, due_date, priority, done |
| `risks` | id, event_id, description, likelihood, impact, backup_plan |

Each `event_id` links back to `events`, and deleting an event also deletes its items.

**Steps**
1. Create a Supabase project and run the SQL that creates the tables above.
2. Put the project's URL and public key in a file named `.env.local`. This file is never uploaded to GitHub. Add the same two values in Vercel's project settings.
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
3. Install the Supabase package (`npm install @supabase/supabase-js`) and rewrite `src/lib/data.js` to read and write the tables. The function names stay the same.
4. Decide who can see the data. The recommended option is Supabase login with Row Level Security, so each user sees only their own events.
5. Deploy: push to GitHub, import the repository into Vercel and add the two keys.

---

## Project history

- **Steps 1–10:** built with React + Vite and saved in the browser. That version is kept as the Git tag `vite-version`.
- **Migration M1–M8:** moved to Next.js with mock data, keeping every feature and the same design (see `MIGRATION_PLAN.md`).

---

<sub>Made for MIS325</sub>
