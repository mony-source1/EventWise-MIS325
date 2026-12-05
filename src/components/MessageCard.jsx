// MessageCard: a centered card with an icon, a title, a short message and one button link.
// Used for "Event not found", "Page not found" and "Something went wrong".
// `eyebrow` (optional) is a small line above the title, e.g. "Error 404".
import Link from 'next/link';

export default function MessageCard({ icon, title, eyebrow, children, linkHref = '/', linkLabel = 'Back to My Events' }) {
  return (
    <div className="empty-state message-card card">
      <span className="empty-icon" aria-hidden="true">
        {icon}
      </span>
      {eyebrow && <p className="message-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      <span className="ornament-rule" aria-hidden="true" />
      <p>{children}</p>
      <Link href={linkHref} className="btn btn-primary">
        {linkLabel}
      </Link>
    </div>
  );
}
