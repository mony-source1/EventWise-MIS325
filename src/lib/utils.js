// utils.js: small helper functions used across the app.
// None of these touch the screen or storage - they just take values in and give values back,
// which makes them easy to test and explain.

// ---------- IDs ----------

// Creates a unique ID for a new event, expense, guest, task or risk.
// crypto.randomUUID() is built into modern browsers; the fallback uses time + a random number.
export function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- Money ----------

const moneyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

// 1234.5 -> "$1,234.50"
export function formatMoney(amount) {
  return moneyFormatter.format(Number(amount) || 0);
}

// ---------- Dates ----------
// Dates are saved as text in the form "YYYY-MM-DD" (the format an <input type="date"> uses).

// Turns "2026-12-05" into a Date at local midnight.
// (new Date("2026-12-05") would use UTC and can show the wrong day in US time zones.)
export function parseDate(dateText) {
  if (!dateText) return null;
  const [year, month, day] = dateText.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Today's date as "YYYY-MM-DD".
export function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// "2026-12-05" -> "Sat, Dec 5, 2026"
export function formatDate(dateText) {
  const date = parseDate(dateText);
  if (!date) return '';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Whole days from today until the date (0 = today, negative = already passed).
export function daysUntil(dateText) {
  const date = parseDate(dateText);
  if (!date) return null;
  const today = parseDate(todayISO());
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((date - today) / msPerDay);
}

// A friendly countdown label, e.g. "In 12 days", "Tomorrow", "Today", "3 days ago".
export function countdownLabel(dateText) {
  const days = daysUntil(dateText);
  if (days === null) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days > 1) return `In ${days} days`;
  return `${Math.abs(days)} days ago`;
}

// ---------- Summaries ----------
// These calculate the numbers shown on event cards and the Overview tab.

// Budget: how much was spent and how much is left.
export function budgetSummary(event) {
  const budget = Number(event.budget) || 0;
  const spent = event.expenses.reduce((total, e) => total + (Number(e.amount) || 0), 0);
  const remaining = budget - spent;
  // percentUsed is capped at 100 so progress bars never overflow
  const percentUsed = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  return { budget, spent, remaining, percentUsed, overBudget: remaining < 0 };
}

// Spending grouped by category, largest first, e.g. [{ category: 'Food & Drink', total: 300 }, ...]
export function spendingByCategory(expenses) {
  const totals = {};
  for (const e of expenses) {
    totals[e.category] = (totals[e.category] || 0) + (Number(e.amount) || 0);
  }
  return Object.entries(totals)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

// Guests: how many invitations and how many answered each RSVP option.
export function guestSummary(guests) {
  const counts = { Yes: 0, No: 0, Maybe: 0, Pending: 0 };
  let attending = 0; // number of people coming, including each guest's party size
  for (const g of guests) {
    counts[g.rsvp] = (counts[g.rsvp] || 0) + 1;
    if (g.rsvp === 'Yes') attending += Number(g.partySize) || 1;
  }
  return { total: guests.length, attending, ...counts };
}

// Tasks: how many are done, and how many are overdue.
export function taskSummary(tasks) {
  const done = tasks.filter((t) => t.done).length;
  const overdue = tasks.filter((t) => isOverdue(t)).length;
  const percentDone = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
  return { total: tasks.length, done, overdue, percentDone };
}

// A task is overdue if it isn't done and its due date is before today.
export function isOverdue(task) {
  return !task.done && Boolean(task.dueDate) && daysUntil(task.dueDate) < 0;
}

// Risks: how many are listed, how many still need a backup plan, and how many are serious.
export function riskSummary(risks) {
  const noPlan = risks.filter((r) => !r.backupPlan || !r.backupPlan.trim()).length;
  const high = risks.filter((r) => r.likelihood === 'High' || r.impact === 'High').length;
  return { total: risks.length, noPlan, high };
}

// ---------- Choice lists (used by dropdowns) ----------
export const EXPENSE_CATEGORIES = [
  'Venue',
  'Food & Drink',
  'Decorations',
  'Entertainment',
  'Supplies',
  'Other',
];
export const RSVP_OPTIONS = ['Pending', 'Yes', 'No', 'Maybe'];
export const LEVELS = ['Low', 'Medium', 'High'];

// ---------- Event types ----------
// The stored values (also allowed by the database's CHECK rule on events.event_type).
// 'Other' is the neutral default for new events and for older events saved before
// event types existed.
export const EVENT_TYPES = ['Wedding', 'Graduation', 'Birthday', 'Business', 'Other'];
export const DEFAULT_EVENT_TYPE = 'Other';

// What people see on screen (only Business has a longer label).
const EVENT_TYPE_LABELS = { Business: 'Business / Conference' };

// Any missing or unknown value becomes the neutral default.
export function normalizeEventType(value) {
  return EVENT_TYPES.includes(value) ? value : DEFAULT_EVENT_TYPE;
}

// 'Business' -> 'Business / Conference'; others are shown as stored.
export function eventTypeLabel(value) {
  const type = normalizeEventType(value);
  return EVENT_TYPE_LABELS[type] || type;
}
