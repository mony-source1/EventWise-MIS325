// "/events/[id]/edit" - Edit an existing event.
// [id] in the folder name means this part of the address can be any event id.
import EventFormPage from '@/views/EventFormPage.jsx';

export const metadata = { title: 'Edit event' };

export default function Page() {
  return <EventFormPage />;
}
