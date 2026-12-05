// config.js: reads the app's settings from .env.local (or from Vercel later).
//
// NEXT_PUBLIC_DATA_SOURCE chooses where data is saved:
//   "supabase" -> the Supabase database (sign-in required)
//   anything else, or not set -> mock data saved in this browser (the default)
//
// Note: Next.js copies NEXT_PUBLIC_ values into the app when the dev server
// starts or the app is built, so restart "npm run dev" after changing them.

export const DATA_SOURCE = process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' ? 'supabase' : 'mock';

export const isSupabaseMode = DATA_SOURCE === 'supabase';

// Both Supabase values are designed to be public (they are safe in the browser).
// Row Level Security in the database is what protects each user's data.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
