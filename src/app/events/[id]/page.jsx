// "/events/[id]" - Event dashboard (banner + Overview, Budget, Guests, Tasks & Risks tabs).
// The browser-tab title is set to the event's name by the dashboard once the event loads.
//
// <Suspense> is required by Next.js because the dashboard reads "?tab=..." from the address.
import { Suspense } from 'react';
import EventDashboard from '@/views/EventDashboard.jsx';
import Loading from '@/components/Loading.jsx';

export const metadata = { title: 'Event' };

export default function Page() {
  return (
    <Suspense fallback={<Loading label="Loading event…" />}>
      <EventDashboard />
    </Suspense>
  );
}
