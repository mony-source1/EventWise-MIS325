// NotFoundPage: shown when the address doesn't match any page.
import MessageCard from '@/components/MessageCard.jsx';
import Icon from '@/components/Icon.jsx';

export default function NotFoundPage() {
  return (
    <MessageCard icon={<Icon name="compass" />} title="Page not found" eyebrow="Error 404">
      We couldn&apos;t find that page. It may have been moved or the link may be wrong.
    </MessageCard>
  );
}
