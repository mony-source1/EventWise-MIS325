// AuthGate: protects every page in SUPABASE mode.
//
//   mock mode                 -> shows the page (no sign-in in mock mode)
//   /login                    -> always shows (it's where people sign in)
//   still checking sign-in    -> "Checking your sign-in…"
//   signed out                -> sends the visitor to /login and shows nothing private
//   signed in, samples loading-> "Preparing your events…"
//   signed in                 -> shows the page
//
// After signing in, people come back to the page they asked for (?next=...).
'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from './AuthProvider.jsx';
import Loading from './Loading.jsx';
import MessageCard from './MessageCard.jsx';
import Icon from './Icon.jsx';

export default function AuthGate({ children }) {
  const auth = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const onLoginPage = pathname === '/login';
  const mustRedirect = auth.mode === 'supabase' && auth.status === 'signedOut' && !onLoginPage;

  useEffect(() => {
    if (!mustRedirect) return;
    const params = new URLSearchParams();
    if (auth.endReason !== 'signed-out') {
      params.set('next', window.location.pathname + window.location.search);
    }
    if (auth.endReason) params.set('reason', auth.endReason);
    router.replace(`/login?${params.toString()}`);
  }, [mustRedirect, auth.endReason, router]);

  if (auth.mode === 'mock' || onLoginPage) return children;

  if (auth.status === 'misconfigured') {
    return (
      <MessageCard icon={<Icon name="settings" />} title="Supabase is not set up yet" linkHref="/" linkLabel="Try again">
        Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then
        restart the app. To use the demo data instead, leave NEXT_PUBLIC_DATA_SOURCE empty.
      </MessageCard>
    );
  }
  if (auth.status === 'loading') return <Loading label="Checking your sign-in…" />;
  if (auth.status === 'signedOut') return <Loading label="Taking you to the sign-in page…" />;
  if (auth.demo.status === 'idle' || auth.demo.status === 'loading') {
    return <Loading label="Preparing your events…" />;
  }

  return (
    <>
      {auth.demo.status === 'error' && (
        <p className="alert alert-warning" role="alert">
          <span>The sample events could not be loaded: {auth.demo.error}</span>
          <button type="button" className="link-button" onClick={auth.retryDemo}>
            Try again
          </button>
        </p>
      )}
      {children}
    </>
  );
}
