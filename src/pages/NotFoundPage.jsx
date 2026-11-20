// NotFoundPage: shown when the address doesn't match any page.
import { Link } from 'react-router-dom';
import usePageTitle from '../usePageTitle.js';

export default function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <div className="empty-state card">
      <span className="empty-icon" aria-hidden="true">🧭</span>
      <h1>Page not found</h1>
      <p>We couldn't find that page. It may have been moved or the link may be wrong.</p>
      <Link to="/" className="btn btn-primary">
        Back to My Events
      </Link>
    </div>
  );
}
