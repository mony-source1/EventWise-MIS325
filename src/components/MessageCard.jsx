// MessageCard: a centered card with an icon, a title, a short message and one button link.
// Used for "Event not found", "Page not found" and "Something went wrong".
import Link from 'next/link';

export default function MessageCard({ icon, title, children, linkHref = '/', linkLabel = 'Back to My Events' }) {
  return (
    <div className="empty-state card">
      <span className="empty-icon" aria-hidden="true">
        {icon}
      </span>
      <h1>{title}</h1>
      <p>{children}</p>
      <Link href={linkHref} className="btn btn-primary">
        {linkLabel}
      </Link>
    </div>
  );
}
