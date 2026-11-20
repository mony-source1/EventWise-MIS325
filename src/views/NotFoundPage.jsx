// NotFoundPage: shown when the address doesn't match any page.
import MessageCard from '@/components/MessageCard.jsx';

export default function NotFoundPage() {
  return (
    <MessageCard icon="🧭" title="Page not found">
      We couldn&apos;t find that page. It may have been moved or the link may be wrong.
    </MessageCard>
  );
}
