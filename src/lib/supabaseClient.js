// supabaseClient.js: creates ONE shared connection to Supabase for the whole app.
//
// It is only created when something first asks for it (getSupabase()), so in
// mock mode Supabase is never contacted at all.
//
// The connection:
//   - keeps the user signed in between visits (persistSession)
//   - refreshes the sign-in automatically before it expires (autoRefreshToken)
//   - finishes sign-in when the user arrives from the confirmation email link
//     (detectSessionInUrl)
// It is only used by pages that already run in the browser ('use client').

import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, isSupabaseConfigured } from './config.js';

let client = null;

export function getSupabase() {
  if (client) return client;

  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not set up yet. Add NEXT_PUBLIC_SUPABASE_URL and ' +
        'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart "npm run dev".'
    );
  }

  client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}
