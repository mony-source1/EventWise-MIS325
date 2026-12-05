// data.js: the ONLY file in EventWise that reads or writes data.
//
// RIGHT NOW (mock data, as the professor asked):
//   - The first visit starts with the sample events from mockData.js.
//   - Every change is saved in the browser's localStorage, so it survives a page refresh.
//   - resetDemoData() puts the sample events back.
//
// LATER (Supabase, after Thanksgiving):
//   Only this file gets rewritten to talk to the Supabase database. Every function keeps
//   the same name, inputs and outputs, so no page or component has to change.
//
// Why every function is "async":
//   A real database answers over the internet, so the app has to WAIT for it.
//   The mock functions already work the same way (with a tiny pretend delay), which means
//   the pages are written correctly for Supabase from day one.

import { createId, normalizeEventType } from './utils.js';
import { createSampleEvents } from './mockData.js';

const STORAGE_KEY = 'eventwise-data';
const LIST_NAMES = ['expenses', 'guests', 'tasks', 'risks'];
const MOCK_DELAY_MS = 120; // pretend network time, so "Loading…" states can be seen and tested

// ---------- Internal helpers (not used outside this file) ----------

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Copies data before handing it out, like a database would.
// (So a page changing an object by mistake can't silently change the saved data.)
const copy = (value) => JSON.parse(JSON.stringify(value));

// Makes sure an event has every field and list it needs (protects against old or imported data).
function normalizeEvent(event) {
  const clean = {
    id: event.id || createId(),
    name: String(event.name || 'Untitled event'),
    date: String(event.date || ''),
    location: String(event.location || ''),
    budget: Number(event.budget) || 0,
    description: String(event.description || ''),
    // Events saved before event types existed (or with an unknown type) read as 'Other'.
    // Reading never rewrites storage; the value is only saved when the event changes.
    eventType: normalizeEventType(event.eventType),
    createdAt: event.createdAt || new Date().toISOString(),
  };
  for (const list of LIST_NAMES) {
    clean[list] = Array.isArray(event[list]) ? event[list] : [];
  }
  return clean;
}

// Reads all events from localStorage. The first time ever, it saves the sample events.
function readAll() {
  if (typeof window === 'undefined') return []; // on the server there is no browser storage
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) {
      const samples = createSampleEvents();
      writeAll(samples);
      return samples;
    }
    const data = JSON.parse(text);
    return Array.isArray(data.events) ? data.events.map(normalizeEvent) : [];
  } catch {
    // Storage blocked or data damaged: show the samples instead of crashing.
    return createSampleEvents();
  }
}

function writeAll(events) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, events }));
  } catch {
    // Storage full or blocked (e.g. some private-browsing modes). The app keeps working,
    // but changes won't survive a page refresh.
    console.warn('EventWise: could not save to localStorage.');
  }
}

// Finds one event, or throws a friendly error if it doesn't exist.
function findEvent(events, eventId) {
  const event = events.find((e) => e.id === eventId);
  if (!event) throw new Error('Event not found.');
  return event;
}

// ---------- Events ----------

// All events. (Sorting is done by the page.)
export async function getEvents() {
  await wait(MOCK_DELAY_MS);
  return copy(readAll());
}

// One event with all its expenses, guests, tasks and risks, or null if it doesn't exist.
export async function getEvent(eventId) {
  await wait(MOCK_DELAY_MS);
  const event = readAll().find((e) => e.id === eventId);
  return event ? copy(event) : null;
}

// Adds a new event. `details` = { name, date, location, budget, description, eventType }.
// Returns the new event (including its new id).
export async function createEvent(details) {
  await wait(MOCK_DELAY_MS);
  const event = normalizeEvent({ ...details, id: createId(), createdAt: new Date().toISOString() });
  writeAll([...readAll(), event]);
  return copy(event);
}

// Changes an event's main details. Returns the updated event.
export async function updateEvent(eventId, changes) {
  await wait(MOCK_DELAY_MS);
  const events = readAll();
  const old = findEvent(events, eventId);
  const updated = normalizeEvent({ ...old, ...changes, id: old.id });
  writeAll(events.map((e) => (e.id === eventId ? updated : e)));
  return copy(updated);
}

// Deletes an event and everything inside it.
export async function deleteEvent(eventId) {
  await wait(MOCK_DELAY_MS);
  writeAll(readAll().filter((e) => e.id !== eventId));
}

// ---------- Items inside an event ----------
// `listName` is one of: 'expenses', 'guests', 'tasks', 'risks'.
// Each function returns the whole updated event, so the page can show it right away.

async function changeList(eventId, listName, changeFn) {
  if (!LIST_NAMES.includes(listName)) throw new Error(`Unknown list: ${listName}`);
  await wait(MOCK_DELAY_MS);
  const events = readAll();
  const event = findEvent(events, eventId);
  const updated = { ...event, [listName]: changeFn(event[listName]) };
  writeAll(events.map((e) => (e.id === eventId ? updated : e)));
  return copy(updated);
}

// e.g. addItem(id, 'guests', { name: 'Sam', rsvp: 'Pending', partySize: 1 })
export function addItem(eventId, listName, item) {
  return changeList(eventId, listName, (list) => [...list, { ...item, id: createId() }]);
}

// e.g. updateItem(id, 'tasks', taskId, { done: true })
export function updateItem(eventId, listName, itemId, changes) {
  return changeList(eventId, listName, (list) =>
    list.map((item) => (item.id === itemId ? { ...item, ...changes, id: item.id } : item))
  );
}

export function removeItem(eventId, listName, itemId) {
  return changeList(eventId, listName, (list) => list.filter((item) => item.id !== itemId));
}

// ---------- Backup and demo data ----------

// Builds the text for a backup file containing every event.
export async function exportData() {
  const backup = {
    app: 'EventWise',
    version: 2,
    exportedAt: new Date().toISOString(),
    events: await getEvents(),
  };
  return JSON.stringify(backup, null, 2);
}

// Checks a backup file's text WITHOUT saving it, and returns the events inside.
// Throws an Error with a friendly message if the file isn't a valid EventWise backup.
// (Not async: it only reads the file text, it doesn't touch the data.)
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
  return data.events.map(normalizeEvent);
}

// REPLACES all current events with the given ones (used by Import after the user confirms).
export async function replaceAllEvents(events) {
  await wait(MOCK_DELAY_MS);
  const clean = events.map(normalizeEvent);
  writeAll(clean);
  return copy(clean);
}

// Puts the sample events back (and removes everything else). Returns the samples.
export async function resetDemoData() {
  await wait(MOCK_DELAY_MS);
  const samples = createSampleEvents();
  writeAll(samples);
  return copy(samples);
}
