# EventWise — Development Plan

**Course:** MIS 325, Washington State University — Final Project
**App:** EventWise, an event planning assistant for small and medium-sized events
**Status:** Steps 1–10 are complete. Following the professor's recommendation, the app was then **moved to Next.js with mock data** (see `MIGRATION_PLAN.md`, steps M1–M8, all complete), and **connected to Supabase** with sign-in and Row Level Security (steps S1–S6, complete; 33/33 database security checks pass). Step 11, deployment to **Vercel**, follows `DEPLOYMENT.md`.

**Decisions confirmed:** localStorage storage, React + Vite + plain CSS, Export/Import backup included, all planned pages and features kept. (React Router 7 was used instead of 6 because version 6 had security warnings.)

> **Note:** This document describes the original React + Vite version, which is saved as the Git tag `vite-version`. The pages, features, data model and design below all still apply. The technology table and project structure have changed. For the current versions of those, see `README.md`.

---

## 1. Goal

EventWise helps one person plan a small or medium-sized event, such as a club meeting, a birthday party, a workshop or a fundraiser, all in one place. The user can:

1. **Manage events:** name, date, location and estimated budget.
2. **Track the budget:** log expenses and see the total spent and what's left.
3. **Manage guests:** keep a guest list and track RSVPs.
4. **Manage tasks and risks:** keep a checklist of planning tasks and list possible risks, each with a simple backup plan.

The app should be beginner-friendly, look professional and deploy to Vercel at no cost.

### Out of scope (by design)
- No payment systems
- No vendor booking
- No external APIs or third-party data services
- No AI or prediction features
- No user accounts or login (see section 4, "Data storage")

---

## 2. Pages and Layout

Every page uses the same layout:

- **Header:** the EventWise name/logo on the left and a link back to "My Events."
- **Main content area:** the page itself.
- **Footer:** **"Made for MIS325"**, the year, and "Washington State University."

### Page 1 — Home / My Events (`/`)
- A short welcome line explaining what EventWise does.
- A **"+ New Event"** button.
- A grid of **event cards**. Each card shows the event name, date, location, the budget compared with spending (for example, "$420 of $1,000 spent"), and the guest count.
- An **empty state** when there are no events yet: a friendly message and a "Create your first event" button.
- Each card has **Open**, **Edit** and **Delete** buttons. Delete asks for confirmation first.

### Page 2 — Create / Edit Event (`/events/new`, `/events/:id/edit`)
- A form with these fields:
  - **Event name** (required)
  - **Date** (required, uses a date picker)
  - **Location** (required)
  - **Estimated budget** in dollars (required, must be 0 or more)
  - **Description** (optional)
- The app checks the fields and shows clear error messages next to any field that needs fixing.
- **Save** and **Cancel** buttons. Saving opens the event's dashboard.

### Page 3 — Event Dashboard (`/events/:id`)
The main working page for a single event. At the top is a summary banner with the event name, date, location and how many days are left until the event. Below it are **tabs**, so the user never has to leave the page:

#### Tab A — Overview
Four summary cards:
- **Budget:** amount spent, amount remaining, and a progress bar that turns red when spending goes over budget.
- **Guests:** how many have answered Yes, No or Maybe, or haven't replied (Pending).
- **Tasks:** how many are done, for example "5 of 8 done," with a progress bar.
- **Risks:** how many risks are listed and how many of them still have no backup plan.

#### Tab B — Budget
- An **"Add expense"** form with: description, category (Venue, Food & Drink, Decorations, Entertainment, Supplies, Other), amount and date.
- An **expense table** with a Delete button on each row.
- **Totals** shown at the top: Estimated budget, Total spent and Remaining. "Remaining" turns red, with an "Over budget" warning, if it goes below zero.
- A simple **spending-by-category** breakdown using plain bars. No chart library is needed.

#### Tab C — Guests
- An **"Add guest"** form with: name (required), email (optional), phone (optional) and number of people (default 1).
- A **guest table** where the RSVP status (Pending, Yes, No, Maybe) can be changed with a dropdown on each row.
- **Filter buttons:** All, Yes, No, Maybe, Pending.
- A count of how many people are attending in total, including each guest's party size.
- A Delete button on each row.

#### Tab D — Tasks & Risks
**Tasks:**
- An **"Add task"** form with: title (required), due date (optional) and priority (Low, Medium, High).
- A **task checklist** where checking a box marks the task done and crosses it out. Unfinished tasks come first and are sorted by due date.
- Tasks past their due date are marked "Overdue."
- A Delete button on each task.

**Risks:**
- An **"Add risk"** form with: risk description (for example, "Rain on event day"), likelihood (Low, Medium, High), impact (Low, Medium, High) and backup plan (for example, "Reserve the indoor hall").
- A **risk list** with colored labels for likelihood and impact. Any risk without a backup plan is highlighted so the user remembers to add one.
- Edit and Delete buttons on each risk.

### Page 4 — Not Found (any other URL)
A friendly "Page not found" message and a link back to My Events.

---

## 3. Technology Choices

| Area | Choice | Why |
|---|---|---|
| Framework | **React 18** | The most widely used beginner-friendly UI library. Components keep each feature in its own file. |
| Build tool | **Vite** | Fast, simple setup with little configuration. Vercel detects it automatically. |
| Language | **JavaScript (JSX)** | Easier for beginners than TypeScript. |
| Routing | **React Router** | Gives each page a clean web address (`/events/123`). |
| Styling | **Plain CSS** with shared color/spacing variables | No extra framework to learn. Easy to read and change. Makes a clean, consistent, professional look. |
| Data storage | **Browser localStorage** | No server, database or API is needed. Data is saved automatically and stays after a page refresh. |
| Hosting | **Vercel** (free tier) | Builds and deploys automatically when code is pushed to GitHub. |
| Version control | **Git + GitHub** (`mony-source1/EventWise-MIS325`) | Already set up. |

### Data storage: what this means in practice
- All data is saved in the user's own browser. There's no account, no server and no cost.
- **Limitation:** data doesn't sync between devices or browsers, and clearing browser data erases it. That's fine for a course project demo, and the plan states it openly.
- **Optional extra:** an "Export / Import" button that saves all events to a `.json` file and loads them back, so data can be backed up or moved to another computer. This is the only optional feature and can be dropped if time is short.

### Data model (what gets saved)
```
Event
  id, name, date, location, budget, description, createdAt
  expenses: [ { id, description, category, amount, date } ]
  guests:   [ { id, name, email, phone, partySize, rsvp } ]
  tasks:    [ { id, title, dueDate, priority, done } ]
  risks:    [ { id, description, likelihood, impact, backupPlan } ]
```
All events are stored together under a single localStorage key, `eventwise-data`.

---

## 4. Design Guidelines

- **Colors:** a navy/slate base with one accent color (teal), plus green for good news, amber for warnings and red for over budget or overdue. Text has strong contrast so it's easy to read.
- **Fonts:** the computer's built-in system font, so it loads instantly. Clear heading sizes.
- **Layout:** cards with soft shadows and plenty of white space. The maximum content width is about 1100px.
- **Mobile-friendly:** works on phones. Tables turn into stacked cards and forms become a single column on narrow screens.
- **Accessibility:** every form field has a label, the app works with the keyboard alone, focus outlines are visible, and color is never the only way information is shown.
- **Friendly feedback:** empty states, confirmation before deleting, and clear error messages.

---

## 5. Project Structure (planned)

```
EventWise/
├── index.html
├── package.json
├── vite.config.js
├── vercel.json              # makes page links like /events/123 work on Vercel
├── .gitignore
├── README.md                # what the app is, how to run it, live link
├── PLAN.md                  # this file
└── src/
    ├── main.jsx             # app entry point
    ├── App.jsx              # routes + shared layout
    ├── styles.css           # all styling
    ├── storage.js           # load/save to localStorage
    ├── utils.js             # money formatting, dates, id generation
    ├── components/
    │   ├── Header.jsx
    │   ├── Footer.jsx       # "Made for MIS325"
    │   ├── EventCard.jsx
    │   ├── ProgressBar.jsx
    │   └── ConfirmButton.jsx
    └── pages/
        ├── HomePage.jsx
        ├── EventFormPage.jsx
        ├── EventDashboard.jsx
        ├── tabs/
        │   ├── OverviewTab.jsx
        │   ├── BudgetTab.jsx
        │   ├── GuestsTab.jsx
        │   └── TasksRisksTab.jsx
        └── NotFoundPage.jsx
```

---

## 6. Development Steps

Each step ends with a working app and its own Git commit, so progress is easy to follow and easy to undo. I'll ask before each push to GitHub.

1. **Project setup:** create the Vite + React app, add React Router, `.gitignore` and `vercel.json`. Build the shared Header, Footer ("Made for MIS325") and basic styling. Check that it runs locally (`npm run dev`).
2. **Data layer:** write `storage.js` and `utils.js` to load, save, create IDs and format money and dates.
3. **Feature 1, Event Management:** build the My Events page, the Create/Edit form with field checks, and Delete with confirmation.
4. **Event Dashboard shell:** build the summary banner, the tab bar and the Overview tab.
5. **Feature 2, Budget Tracking:** build the expense form, expense table, totals, over-budget warning and category breakdown.
6. **Feature 3, Guest Management:** build the guest form, guest table, RSVP dropdown, filters and headcount.
7. **Feature 4, Task & Risk Management:** build the task checklist with priorities and overdue labels, and the risk list with backup plans.
8. **Polish:** add empty states, check the mobile layout, run accessibility checks and make styling consistent. Optionally add Export/Import.
9. **Testing:** go through every feature in the browser (add, edit, delete, refresh to confirm data is kept, phone width) and fix any problems.
10. **Documentation:** write the README with a description, features, how to run it and the tech stack.
11. **Deploy to Vercel** (with your approval): connect the GitHub repo to Vercel, check the live site and add the live link to the README.

---

## 7. How to Run It (after it's built)

```
npm install
npm run dev      # opens at http://localhost:5173
npm run build    # production build (what Vercel runs)
```

---

## 8. Decisions for You to Confirm

1. **Storage:** is localStorage (no login, data saved in each browser) OK? The alternative is a real database with user accounts, which is much more complex.
2. **Tech stack:** React + Vite + plain CSS? A simpler option is plain HTML/CSS/JavaScript with no framework.
3. **Optional Export/Import:** include it, or skip it?
4. **Anything to add or remove** from the pages above?

Once you approve, or tell me what to change, I'll start with Step 1.
