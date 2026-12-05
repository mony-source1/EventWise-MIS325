// AuthProvider: keeps track of who is signed in, for the whole app.
//
// In MOCK mode there is no sign-in at all: it simply reports mode 'mock'.
//
// In SUPABASE mode it:
//   - checks for a saved sign-in when the app opens ("loading" -> "signedIn" / "signedOut")
//   - listens for sign-in and sign-out (including the confirmation-email link and
//     a session that has expired)
//   - loads the 3 sample events ONCE per account, right after sign-in
//     (the database remembers it; see initialize_demo_data in schema.sql)
//   - offers signOut() for the header's Sign out button
//
// Any component can read this with:  const auth = useAuth();
'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseMode, isSupabaseConfigured } from '@/lib/config.js';
import { getSupabase } from '@/lib/supabaseClient.js';
import { initializeDemoData } from '@/lib/data.js';

const AuthContext = createContext(null);

const MOCK_AUTH = {
  mode: 'mock',
  status: 'mock',
  user: null,
  endReason: '',
  demo: { status: 'done', error: '' },
  signOut: async () => {},
  retryDemo: () => {},
};

export function useAuth() {
  return useContext(AuthContext) ?? MOCK_AUTH;
}

export default function AuthProvider({ children }) {
  if (!isSupabaseMode) {
    return <AuthContext.Provider value={MOCK_AUTH}>{children}</AuthContext.Provider>;
  }
  return <SupabaseAuthProvider>{children}</SupabaseAuthProvider>;
}

function SupabaseAuthProvider({ children }) {
  // status: 'loading' | 'signedIn' | 'signedOut' | 'misconfigured'
  const [session, setSession] = useState({ status: 'loading', user: null });
  // why the last sign-in ended: '' | 'signed-out' (button) | 'expired' (not by the user)
  const [endReason, setEndReason] = useState('');
  // sample events for this account: 'idle' | 'loading' | 'done' | 'error'
  const [demo, setDemo] = useState({ userId: null, status: 'idle', error: '' });

  const signingOut = useRef(false); // true while the user's own Sign out is running
  const currentUserId = useRef(null);

  // ---------- Watch the sign-in state ----------
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSession({ status: 'misconfigured', user: null });
      return undefined;
    }
    const supabase = getSupabase();
    let active = true;

    function apply(user) {
      if (!active) return;
      if (!user && currentUserId.current) {
        // Someone was signed in and now isn't: either they clicked Sign out, or the
        // session ended by itself (expired, revoked, or signed out in another tab).
        setEndReason(signingOut.current ? 'signed-out' : 'expired');
        signingOut.current = false;
      }
      if (user) setEndReason('');
      currentUserId.current = user?.id ?? null;
      setSession({ status: user ? 'signedIn' : 'signedOut', user: user ?? null });
    }

    supabase.auth
      .getSession()
      .then(({ data }) => apply(data.session?.user ?? null))
      .catch(() => apply(null));

    // Note: only plain state updates happen inside this listener (Supabase recommends
    // not calling other Supabase functions directly from it).
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      apply(newSession?.user ?? null);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // ---------- Sample events, once per account ----------
  const userId = session.user?.id ?? null;
  const loadDemo = useCallback((id) => {
    setDemo({ userId: id, status: 'loading', error: '' });
    initializeDemoData()
      .then(() => setDemo({ userId: id, status: 'done', error: '' }))
      .catch((error) => setDemo({ userId: id, status: 'error', error: error.message }));
  }, []);

  useEffect(() => {
    if (session.status !== 'signedIn' || !userId) return;
    if (demo.userId === userId && demo.status !== 'idle') return; // already started for this user
    loadDemo(userId);
  }, [session.status, userId, demo.userId, demo.status, loadDemo]);

  const signOut = useCallback(async () => {
    signingOut.current = true;
    // scope 'local' signs out this browser only (other devices stay signed in)
    const { error } = await getSupabase().auth.signOut({ scope: 'local' });
    if (error) {
      signingOut.current = false;
      throw error;
    }
  }, []);

  const value = {
    mode: 'supabase',
    status: session.status,
    user: session.user,
    endReason,
    demo: demo.userId === userId ? demo : { status: 'idle', error: '' },
    signOut,
    retryDemo: () => userId && loadDemo(userId),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
