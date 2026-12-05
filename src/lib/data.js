// data.js: the ONE place pages and components get their data from.
//
// It chooses between two versions with exactly the same functions:
//   data.mock.js      -> sample data saved in this browser (the DEFAULT)
//   data.supabase.js  -> the Supabase database (sign-in required)
//
// The choice comes from NEXT_PUBLIC_DATA_SOURCE in .env.local (see config.js):
//   "supabase" -> Supabase; empty, "mock" or anything else -> mock.
//
// Pages import from here only, e.g.  import { getEvents } from '@/lib/data.js';
// so switching the data source never requires changing a page.

import * as mock from './data.mock.js';
import * as supabase from './data.supabase.js';
import { DATA_SOURCE, isSupabaseMode } from './config.js';

const source = isSupabaseMode ? supabase : mock;

// Which data source is active: 'mock' or 'supabase' (handy for messages on screen).
export { DATA_SOURCE };

// ---------- Events ----------
export const getEvents = (...args) => source.getEvents(...args);
export const getEvent = (...args) => source.getEvent(...args);
export const createEvent = (...args) => source.createEvent(...args);
export const updateEvent = (...args) => source.updateEvent(...args);
export const deleteEvent = (...args) => source.deleteEvent(...args);

// ---------- Items inside an event (expenses, guests, tasks, risks) ----------
export const addItem = (...args) => source.addItem(...args);
export const updateItem = (...args) => source.updateItem(...args);
export const removeItem = (...args) => source.removeItem(...args);

// ---------- Backup and demo data ----------
export const exportData = (...args) => source.exportData(...args);
export const parseBackup = (...args) => source.parseBackup(...args);
export const replaceAllEvents = (...args) => source.replaceAllEvents(...args);
export const resetDemoData = (...args) => source.resetDemoData(...args);

// Supabase only: loads the sample events once for a new account right after sign-in.
// Mock mode already loads its samples on the first visit, so here it does nothing.
export const initializeDemoData = isSupabaseMode
  ? (...args) => supabase.initializeDemoData(...args)
  : async () => false;
