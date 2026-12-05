// data.supabase.js: the SUPABASE version of the data layer.
//
// It has exactly the same functions, inputs and outputs as data.mock.js, so no page
// or component needs to know which one is being used. data.js picks one of them.
//
// What it does differently from the mock version:
//   - Reads and writes the Supabase tables (events, expenses, guests, tasks, risks).
//   - Translates the database's snake_case column names into the app's camelCase names
//     (event_date ↔ date, party_size ↔ partySize, due_date ↔ dueDate, ...).
//   - Sends only the columns the database allows the app to write (see schema.sql).
//   - Uses two database functions for big changes, so they are all-or-nothing:
//       replace_all_events   -> Import and Reset demo data
//       initialize_demo_data -> loads the sample events once per new account
//   - Turns database errors into short, friendly messages.
//
// Security note: the signed-in user's identity comes from Supabase Auth, and Row Level
// Security in the database makes sure each user can only reach their own rows.

import { getSupabase } from './supabaseClient.js';
import { createSampleEvents } from './mockData.js';
import { EXPENSE_CATEGORIES, RSVP_OPTIONS, LEVELS, EVENT_TYPES, DEFAULT_EVENT_TYPE, normalizeEventType } from './utils.js';

// One request fetches an event together with all of its items.
const EVENT_WITH_ITEMS = '*, expenses(*), guests(*), tasks(*), risks(*)';
const LIST_NAMES = ['expenses', 'guests', 'tasks', 'risks'];

// Database ids are UUIDs, e.g. 3f2b8c1e-...; anything else can't be a real event.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (value) => typeof value === 'string' && UUID_PATTERN.test(value);

// The connection is looked up when needed (tests can swap in a pretend database).
let getClient = getSupabase;
export function __setClientForTesting(fakeClient) {
  getClient = fakeClient ? () => fakeClient : getSupabase;
}

// =====================================================================
// Friendly error messages
// =====================================================================

function friendlyError(error, fallback = 'Something went wrong. Please try again.') {
  const code = error?.code || '';
  const message = error?.message || '';
  let text = fallback;

  if (/fetch|network|Failed to fetch|NetworkError/i.test(message) && !code) {
    text = 'Could not reach the server. Please check your internet connection.';
  } else if (code === '42501' || code === 'PGRST301' || code === 'PGRST303' || /JWT|not signed in|must be signed in/i.test(message)) {
    text = 'Please sign in again to continue.';
  } else if (code === '22023' || code === 'P0001') {
    text = message; // our own clear messages from replace_all_events / initialize_demo_data
  } else if (code === '23503') {
    text = 'Event not found.';
  } else if (code === '23514' || code === '23502') {
    text = 'Some of the information is missing or too long. Please check it and try again.';
  } else if (code === '22P02' || code === '22007' || code === '22008' || code === '22003') {
    text = 'Some of the information has the wrong format. Please check it and try again.';
  }

  const friendly = new Error(text);
  friendly.cause = error; // keeps the original details for debugging, never shown on screen
  return friendly;
}

// Runs a Supabase request and either returns its data or throws a friendly error.
async function run(request, fallback) {
  let result;
  try {
    result = await request;
  } catch (error) {
    throw friendlyError(error, fallback);
  }
  if (result.error) throw friendlyError(result.error, fallback);
  return result.data;
}

// =====================================================================
// Translating between database rows (snake_case) and app objects (camelCase)
// =====================================================================

// Oldest first, so lists keep the order the items were added in (like the mock version).
const byCreated = (a, b) => (a.created_at || '').localeCompare(b.created_at || '') || a.id.localeCompare(b.id);

function toEvent(row) {
  return {
    id: row.id,
    name: row.name,
    date: row.event_date,
    location: row.location,
    budget: Number(row.budget),
    description: row.description ?? '',
    // Missing (database not migrated yet) or unknown -> the neutral 'Other'.
    eventType: normalizeEventType(row.event_type),
    createdAt: row.created_at,
    expenses: [...(row.expenses || [])].sort(byCreated).map((x) => ({
      id: x.id,
      description: x.description,
      category: x.category,
      amount: Number(x.amount),
      date: x.expense_date || '',
    })),
    guests: [...(row.guests || [])].sort(byCreated).map((x) => ({
      id: x.id,
      name: x.name,
      email: x.email ?? '',
      phone: x.phone ?? '',
      partySize: x.party_size,
      rsvp: x.rsvp,
    })),
    tasks: [...(row.tasks || [])].sort(byCreated).map((x) => ({
      id: x.id,
      title: x.title,
      dueDate: x.due_date || '',
      priority: x.priority,
      done: x.done,
    })),
    risks: [...(row.risks || [])].sort(byCreated).map((x) => ({
      id: x.id,
      description: x.description,
      likelihood: x.likelihood,
      impact: x.impact,
      backupPlan: x.backup_plan ?? '',
    })),
  };
}

// For each list: the database table, and how each app field maps to a database column.
// Only these columns are ever sent (they match the column grants in schema.sql).
const optionalDate = (value) => (value ? value : null); // '' -> null for optional dates
const LIST_COLUMNS = {
  expenses: {
    description: ['description'],
    category: ['category'],
    amount: ['amount', Number],
    date: ['expense_date', optionalDate],
  },
  guests: {
    name: ['name'],
    email: ['email', (v) => v ?? ''],
    phone: ['phone', (v) => v ?? ''],
    partySize: ['party_size', Number],
    rsvp: ['rsvp'],
  },
  tasks: {
    title: ['title'],
    dueDate: ['due_date', optionalDate],
    priority: ['priority'],
    done: ['done', Boolean],
  },
  risks: {
    description: ['description'],
    likelihood: ['likelihood'],
    impact: ['impact'],
    backupPlan: ['backup_plan', (v) => v ?? ''],
  },
};
const EVENT_COLUMNS = {
  name: ['name'],
  date: ['event_date'],
  location: ['location'],
  budget: ['budget', (v) => Number(v) || 0],
  description: ['description', (v) => v ?? ''],
  eventType: ['event_type', normalizeEventType],
};

// Copies only the known fields that are present, renaming them to database columns.
function toColumns(values, columnMap) {
  const row = {};
  for (const [appField, [column, convert]] of Object.entries(columnMap)) {
    if (values[appField] !== undefined) {
      row[column] = convert ? convert(values[appField]) : values[appField];
    }
  }
  return row;
}

function checkListName(listName) {
  if (!LIST_NAMES.includes(listName)) throw new Error(`Unknown list: ${listName}`);
}

// =====================================================================
// Events
// =====================================================================

// All of the signed-in user's events, each with its items. (Sorting is done by the page.)
export async function getEvents() {
  const rows = await run(
    getClient().from('events').select(EVENT_WITH_ITEMS).order('created_at', { ascending: true }),
    'Your events could not be loaded.'
  );
  return rows.map(toEvent);
}

// One event with all its items, or null if it doesn't exist (or belongs to someone else).
export async function getEvent(eventId) {
  if (!isUuid(eventId)) return null;
  const row = await run(
    getClient().from('events').select(EVENT_WITH_ITEMS).eq('id', eventId).maybeSingle(),
    'This event could not be loaded.'
  );
  return row ? toEvent(row) : null;
}

// Adds a new event. `details` = { name, date, location, budget, description, eventType }.
// Returns the new event (including its new id).
export async function createEvent(details) {
  const row = await run(
    getClient()
      .from('events')
      .insert(toColumns(details, EVENT_COLUMNS))
      .select(EVENT_WITH_ITEMS)
      .single(),
    'Your event could not be saved.'
  );
  return toEvent(row);
}

// Changes an event's main details. Returns the updated event.
export async function updateEvent(eventId, changes) {
  if (!isUuid(eventId)) throw new Error('Event not found.');
  const row = await run(
    getClient()
      .from('events')
      .update(toColumns(changes, EVENT_COLUMNS))
      .eq('id', eventId)
      .select(EVENT_WITH_ITEMS)
      .maybeSingle(),
    'Your changes could not be saved.'
  );
  if (!row) throw new Error('Event not found.');
  return toEvent(row);
}

// Deletes an event; the database deletes its items automatically (cascade).
export async function deleteEvent(eventId) {
  if (!isUuid(eventId)) return; // nothing to delete (same as the mock version)
  await run(getClient().from('events').delete().eq('id', eventId), 'The event could not be deleted.');
}

// =====================================================================
// Items inside an event
// `listName` is one of: 'expenses', 'guests', 'tasks', 'risks'.
// Each function returns the whole updated event, so the page can show it right away.
// =====================================================================

async function eventOrError(eventId) {
  const event = await getEvent(eventId);
  if (!event) throw new Error('Event not found.');
  return event;
}

export async function addItem(eventId, listName, item) {
  checkListName(listName);
  if (!isUuid(eventId)) throw new Error('Event not found.');
  await run(
    getClient()
      .from(listName)
      .insert({ event_id: eventId, ...toColumns(item, LIST_COLUMNS[listName]) }),
    'That item could not be saved.'
  );
  return eventOrError(eventId);
}

export async function updateItem(eventId, listName, itemId, changes) {
  checkListName(listName);
  if (!isUuid(eventId)) throw new Error('Event not found.');
  if (isUuid(itemId)) {
    await run(
      getClient()
        .from(listName)
        .update(toColumns(changes, LIST_COLUMNS[listName]))
        .eq('id', itemId)
        .eq('event_id', eventId),
      'That change could not be saved.'
    );
  }
  return eventOrError(eventId);
}

export async function removeItem(eventId, listName, itemId) {
  checkListName(listName);
  if (!isUuid(eventId)) throw new Error('Event not found.');
  if (isUuid(itemId)) {
    await run(
      getClient().from(listName).delete().eq('id', itemId).eq('event_id', eventId),
      'That item could not be deleted.'
    );
  }
  return eventOrError(eventId);
}

// =====================================================================
// Backup files and demo data
// =====================================================================

// Builds the text for a backup file containing every event (same format as mock mode).
export async function exportData() {
  const backup = {
    app: 'EventWise',
    version: 2,
    exportedAt: new Date().toISOString(),
    events: await getEvents(),
  };
  return JSON.stringify(backup, null, 2);
}

// ---------- Checking a backup before it reaches the database ----------
// The database checks everything too (and refuses the whole import if anything is
// wrong), but checking here first gives a clear message such as
//   Event 2 "Banquet": the date is missing or not a real date.

const textLength = (value) => [...String(value ?? '')].length; // counts characters like Postgres
const isRealDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

function requireText(value, label, max, where) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new Error(`${where}: ${label} is missing.`);
  if (textLength(text) > max) throw new Error(`${where}: ${label} is longer than ${max} characters.`);
  return text;
}
function optionalText(value, label, max, where) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new Error(`${where}: ${label} must be text.`);
  if (textLength(value) > max) throw new Error(`${where}: ${label} is longer than ${max} characters.`);
  return value;
}
function choice(value, options, fallback, label, where) {
  if (value === undefined || value === null || value === '') return fallback;
  if (!options.includes(value)) throw new Error(`${where}: ${label} "${value}" is not one of ${options.join(', ')}.`);
  return value;
}
function optionalDateValue(value, label, where) {
  if (value === undefined || value === null || value === '') return '';
  if (!isRealDate(value)) throw new Error(`${where}: ${label} is not a real date (YYYY-MM-DD).`);
  return value;
}
const MAX_MONEY = 9999999999.99;

// Returns a cleaned copy of the events (camelCase, the format replace_all_events reads),
// or throws an Error whose message says exactly what is wrong.
function validateForDatabase(events) {
  if (!Array.isArray(events)) throw new Error('This file is not an EventWise backup.');
  if (events.length === 0) throw new Error('The backup has no events, so nothing was replaced.');
  if (events.length > 200) throw new Error('The backup is too large (at most 200 events).');

  return events.map((event, index) => {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      throw new Error(`Event ${index + 1} in the backup is not a valid event.`);
    }
    const where = `Event ${index + 1}${typeof event.name === 'string' && event.name.trim() ? ` "${event.name.trim()}"` : ''}`;

    if (!isRealDate(event.date)) throw new Error(`${where}: the date is missing or not a real date.`);
    const budget = event.budget === undefined || event.budget === null || event.budget === '' ? 0 : Number(event.budget);
    if (!Number.isFinite(budget) || budget < 0 || budget > MAX_MONEY) {
      throw new Error(`${where}: the budget must be a number of 0 or more.`);
    }

    for (const list of LIST_NAMES) {
      if (event[list] !== undefined && event[list] !== null && !Array.isArray(event[list])) {
        throw new Error(`${where}: the ${list} list is not valid.`);
      }
      if ((event[list] || []).length > 500) throw new Error(`${where}: has too many ${list} (at most 500).`);
    }
    const listOf = (name) => event[name] || [];

    return {
      name: requireText(event.name, 'the event name', 80, where),
      date: event.date,
      location: requireText(event.location, 'the location', 100, where),
      budget: Math.round(budget * 100) / 100,
      description: optionalText(event.description, 'the description', 500, where),
      // Old backups have no eventType: they import as 'Other'.
      eventType: choice(event.eventType, EVENT_TYPES, DEFAULT_EVENT_TYPE, 'the event type', where),

      expenses: listOf('expenses').map((x, i) => {
        const at = `${where}, expense ${i + 1}`;
        const amount = Math.round(Number(x?.amount) * 100) / 100;
        if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_MONEY) {
          throw new Error(`${at}: the amount must be more than 0.`);
        }
        return {
          description: requireText(x?.description, 'the description', 80, at),
          category: choice(x?.category, EXPENSE_CATEGORIES, 'Other', 'the category', at),
          amount,
          date: optionalDateValue(x?.date, 'the date', at),
        };
      }),

      guests: listOf('guests').map((x, i) => {
        const at = `${where}, guest ${i + 1}`;
        const partySize = x?.partySize === undefined || x?.partySize === null || x?.partySize === '' ? 1 : Number(x.partySize);
        if (!Number.isInteger(partySize) || partySize < 1 || partySize > 50) {
          throw new Error(`${at}: the party size must be a whole number from 1 to 50.`);
        }
        return {
          name: requireText(x?.name, 'the name', 60, at),
          email: optionalText(x?.email, 'the email', 80, at),
          phone: optionalText(x?.phone, 'the phone', 25, at),
          partySize,
          rsvp: choice(x?.rsvp, RSVP_OPTIONS, 'Pending', 'the RSVP', at),
        };
      }),

      tasks: listOf('tasks').map((x, i) => {
        const at = `${where}, task ${i + 1}`;
        return {
          title: requireText(x?.title, 'the title', 100, at),
          dueDate: optionalDateValue(x?.dueDate, 'the due date', at),
          priority: choice(x?.priority, LEVELS, 'Medium', 'the priority', at),
          done: x?.done === true,
        };
      }),

      risks: listOf('risks').map((x, i) => {
        const at = `${where}, risk ${i + 1}`;
        return {
          description: requireText(x?.description, 'the description', 120, at),
          likelihood: choice(x?.likelihood, LEVELS, 'Medium', 'the likelihood', at),
          impact: choice(x?.impact, LEVELS, 'Medium', 'the impact', at),
          backupPlan: optionalText(x?.backupPlan, 'the backup plan', 300, at),
        };
      }),
    };
  });
}

// Checks a backup file's text WITHOUT saving it, and returns the events inside.
// Throws an Error with a friendly message if the file can't be imported.
// (Not async: it only reads the file text, like the mock version.)
export function parseBackup(jsonText) {
  let data;
  try {
    data = JSON.parse(jsonText);
  } catch {
    throw new Error('This file is not a valid backup (it is not JSON).');
  }
  if (!data || data.app !== 'EventWise' || !Array.isArray(data.events)) {
    throw new Error('This file is not an EventWise backup.');
  }
  return validateForDatabase(data.events);
}

// REPLACES all of the user's events with the given ones, in one all-or-nothing step.
// (Used by Import after the user confirms, and by Reset demo data.) Returns the new events.
export async function replaceAllEvents(events) {
  const clean = validateForDatabase(events);
  await run(
    getClient().rpc('replace_all_events', { p_events: clean }),
    'Your events could not be replaced. Nothing was changed.'
  );
  return getEvents();
}

// Puts the sample events back (and removes everything else). Returns the samples.
export function resetDemoData() {
  return replaceAllEvents(createSampleEvents());
}

// Loads the sample events ONCE for a new account (the database remembers it).
// Returns true if the samples were added just now. Called right after sign-in.
export async function initializeDemoData() {
  const added = await run(
    getClient().rpc('initialize_demo_data', { p_events: createSampleEvents() }),
    'The sample events could not be loaded.'
  );
  return added === true;
}
