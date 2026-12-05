// "/login" - Sign in or create an account (used in Supabase mode).
// <Suspense> is required by Next.js because the page reads "?next=..." from the address.
import { Suspense } from 'react';
import LoginPage from '@/views/LoginPage.jsx';
import Loading from '@/components/Loading.jsx';

export const metadata = { title: 'Sign in' };

export default function Page() {
  return (
    <Suspense fallback={<Loading label="Loading…" />}>
      <LoginPage />
    </Suspense>
  );
}
