// "/events/[id]" - Event dashboard.
// M4 (temporary): the dashboard and its tabs return in step M5 of the migration plan.
import MessageCard from '@/components/MessageCard.jsx';

export const metadata = { title: 'Event' };

export default function Page() {
  return (
    <MessageCard icon="🛠️" title="Event dashboard coming back soon">
      The event dashboard and its tabs return in step M5 of the Next.js migration.
    </MessageCard>
  );
}
