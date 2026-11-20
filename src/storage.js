// storage.js: saves and loads all EventWise data in the browser's localStorage.
//
// localStorage is a small storage area built into every browser. It only holds text,
// so we turn our data into JSON text when saving (JSON.stringify) and back into
// JavaScript objects when loading (JSON.parse).
//
// Every function that changes data follows the same 3 steps:
//   1. load all events   2. change the one we need   3. save all events back
// and returns the updated list so the page can show it right away.

import { createId } from './utils.js';

const STORAGE_KEY = 'eventwise-data';
const LIST_NAMES = ['expenses', 'guests', 'tasks', 'risks'];

// ---------- Load & save ----------

// Returns the array of all events (or an empty array if nothing is saved yet).
export function loadEvents() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return [];
    const data = JSON.parse(text);
    return Array.isArray(data.events) ? data.events.map(normalizeEvent) : [];
  } catch {
    // Storage blocked or data damaged: start fresh instead of crashing the app.
    return [];
  }
}

// Saves the full array of events.
export function saveEvents(events) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, events }));
  } catch {
    // Storage full or blocked (e.g. some private-browsing modes). The app keeps working,
    // but changes won't survive a page refresh.
    console.warn('EventWise: could not save to localStorage.');
  }
}

// Makes sure an event has every field and list it needs (protects against old or imported data).
function normalizeEvent(event) {
  const clean = {
    id: event.id || createId(),
    name: String(event.name || 'Untitled event'),
    date: String(event.date || ''),
    location: String(event.location || ''),
    budget: Number(event.budget) || 0,
    description: String(event.description || ''),
    createdAt: event.createdAt || new Date().toISOString(),
  };
  for (const list of LIST_NAMES) {
    clean[list] = Array.isArray(event[list]) ? event[list] : [];
  }
  return clean;
}

// ---------- Events ----------

// Finds one event by its id (or returns undefined).
export function getEvent(eventId) {
  return loadEvents().find((e) => e.id === eventId);
}

// Adds a new event. `details` = { name, date, location, budget, description }.
// Returns { events, event } so the page can open the new event right away.
export function createEvent(details) {
  const event = normalizeEvent({
    ...details,
    id: createId(),
    createdAt: new Date().toISOString(),
  });
  const events = [...loadEvents(), event];
  saveEvents(events);
  return { events, event };
}

// Changes an event's main details (name, date, location, budget, description).
export function updateEvent(eventId, changes) {
  const events = loadEvents().map((e) =>
    e.id === eventId ? normalizeEvent({ ...e, ...changes, id: e.id }) : e
  );
  saveEvents(events);
  return events;
}

// Deletes an event and everything inside it.
export function deleteEvent(eventId) {
  const events = loadEvents().filter((e) => e.id !== eventId);
  saveEvents(events);
  return events;
}

// ---------- Items inside an event ----------
// `listName` is one of: 'expenses', 'guests', 'tasks', 'risks'.
// Using one set of functions for all four lists keeps the code short.

function changeList(eventId, listName, changeFn) {
  if (!LIST_NAMES.includes(listName)) {
    throw new Error(`Unknown list: ${listName}`);
  }
  const events = loadEvents().map((e) =>
    e.id === eventId ? { ...e, [listName]: changeFn(e[listName]) } : e
  );
  saveEvents(events);
  return events;
}

// Adds an item, e.g. addItem(id, 'guests', { name: 'Sam', rsvp: 'Pending', partySize: 1 })
export function addItem(eventId, listName, item) {
  return changeList(eventId, listName, (list) => [...list, { ...item, id: createId() }]);
}

// Updates fields of one item, e.g. updateItem(id, 'tasks', taskId, { done: true })
export function updateItem(eventId, listName, itemId, changes) {
  return changeList(eventId, listName, (list) =>
    list.map((item) => (item.id === itemId ? { ...item, ...changes, id: item.id } : item))
  );
}

// Removes one item.
export function removeItem(eventId, listName, itemId) {
  return changeList(eventId, listName, (list) => list.filter((item) => item.id !== itemId));
}

// ---------- Export / Import (backup) ----------

// Builds the text for a backup file containing every event.
export function exportData() {
  const backup = {
    app: 'EventWise',
    version: 1,
    exportedAt: new Date().toISOString(),
    events: loadEvents(),
  };
  return JSON.stringify(backup, null, 2);
}

// Checks a backup file's text WITHOUT saving it, and returns the events inside.
// Throws an Error with a friendly message if the file isn't a valid EventWise backup.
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

// Reads a backup file's text and REPLACES all current data with it.
export function importData(jsonText) {
  const events = parseBackup(jsonText);
  saveEvents(events);
  return events;
}
