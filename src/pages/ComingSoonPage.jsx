// ComingSoonPage: a TEMPORARY placeholder for pages that are built in later steps.
// It will be deleted once all real pages exist.
import { Link } from 'react-router-dom';

export default function ComingSoonPage({ title, step }) {
  return (
    <div className="empty-state card">
      <span className="empty-icon" aria-hidden="true">🛠️</span>
      <h1>{title}</h1>
      <p>This page will be built in Step {step} of the development plan.</p>
      <Link to="/" className="btn btn-secondary">
        Back to My Events
      </Link>
    </div>
  );
}
