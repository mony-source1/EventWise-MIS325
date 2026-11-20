# EventWise

**An event planning assistant for small and medium-sized events.**

EventWise keeps an event's budget, guest list, planning tasks and risks in one place, so a club social, a workshop, a birthday party or a fundraiser stays organized from start to finish.

> Final project for **MIS 325**, Washington State University.
> Author: Amani Hamzah Ghunaim

**Live site:** _coming soon (deployed on Vercel)_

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
- **Export / Import backup**: download all events as a `.json` file and load them back, for example on another computer.
- **Responsive design**: works on desktop, tablet and phone.
- **Accessibility**: form labels, keyboard support, visible focus outlines and a "Skip to main content" link.

---

## Technology

| Part | Choice | Why |
|---|---|---|
| User interface | [React 18](https://react.dev/) | Builds the page from small, reusable components |
| Build tool | [Vite](https://vite.dev/) | Fast development server and simple production build |
| Page navigation | [React Router](https://reactrouter.com/) | Gives each page its own address, e.g. `/events/123` |
| Styling | Plain CSS | One file with color variables; no framework to learn |
| Data storage | Browser `localStorage` | No server, database or account needed |
| Hosting | [Vercel](https://vercel.com/) | Free hosting that deploys automatically from GitHub |

**No external APIs, payment systems, vendor booking or AI features**, by design.

### About data storage
All data is saved **in the user's own browser** with `localStorage`. This keeps the app simple and free to run, but it means:
- Data stays on the device and browser where it was entered. It doesn't sync between devices.
- Clearing the browser's site data erases it. Use **Export backup** to keep a copy.

---

## Running it on your computer

You need [Node.js](https://nodejs.org/) version 20.19 or newer (22 or newer recommended).

```bash
# 1. Install the packages (only needed the first time)
npm install

# 2. Start the development server, then open http://localhost:5173
npm run dev

# 3. Optional: build the production version (what Vercel runs)
npm run build

# 4. Optional: preview the production build at http://localhost:4173
npm run preview
```

---

## Project structure

```
EventWise/
├── index.html               # The single HTML page React draws into
├── package.json             # Project info, scripts and packages
├── vite.config.js           # Vite settings (React support)
├── vercel.json              # Makes page links like /events/123 work on Vercel
├── PLAN.md                  # Original development plan
├── public/
│   └── favicon.svg          # Browser tab icon
└── src/
    ├── main.jsx             # Starts the app
    ├── App.jsx              # Page layout and the list of pages (routes)
    ├── styles.css           # All styling (colors, layout, phone sizes)
    ├── storage.js           # Saves/loads data in localStorage, backup export/import
    ├── utils.js             # Helpers: money/date formatting, summaries, dropdown lists
    ├── usePageTitle.js      # Sets the browser tab title on each page
    ├── components/          # Reusable pieces
    │   ├── Header.jsx, Footer.jsx, Logo.jsx, HeroIllustration.jsx
    │   ├── EventCard.jsx    # One event on the My Events page
    │   ├── ProgressBar.jsx  # Colored progress bar
    │   ├── ConfirmButton.jsx# "Delete? Yes / Cancel" button
    │   ├── BackupPanel.jsx  # Export / Import backup
    │   └── ScrollToTop.jsx  # Starts each page at the top
    └── pages/
        ├── HomePage.jsx         # My Events
        ├── EventFormPage.jsx    # Create / Edit event form
        ├── EventDashboard.jsx   # One event: banner + tabs
        ├── NotFoundPage.jsx     # Unknown addresses
        └── tabs/
            ├── OverviewTab.jsx
            ├── BudgetTab.jsx
            ├── GuestsTab.jsx
            └── TasksRisksTab.jsx
```

---

## How the app works (short version)

1. **Data model.** Everything is one list of events. Each event holds its own lists of `expenses`, `guests`, `tasks` and `risks`:
   ```
   Event { id, name, date, location, budget, description,
           expenses[], guests[], tasks[], risks[] }
   ```
2. **Saving.** Every change follows the same three steps in `storage.js`: **load** all events → **change** the one that's needed → **save** them all back to `localStorage`.
3. **Showing.** The event page reads the event from storage each time it draws. When a tab adds or changes something, it saves and then asks the page to redraw, so every number on screen stays up to date.
4. **Summaries.** Small functions in `utils.js` (for example `budgetSummary` and `guestSummary`) calculate the totals shown on cards and the Overview tab.

---

<sub>Made for MIS325</sub>
