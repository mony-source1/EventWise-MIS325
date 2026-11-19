// HomePage ("My Events"): the first page users see.
// In Step 1 it shows the welcome banner, the four feature highlights and an empty state.
// In Step 3 the empty state will be replaced by the real list of event cards.
import { Link } from 'react-router-dom';
import HeroIllustration from '../components/HeroIllustration.jsx';

const FEATURES = [
  { icon: '📅', title: 'Events', text: 'Name, date, location and budget in one place.' },
  { icon: '💰', title: 'Budget', text: 'Log expenses and see what is left to spend.' },
  { icon: '✉️', title: 'Guests', text: 'Keep a guest list and track every RSVP.' },
  { icon: '✅', title: 'Tasks & Risks', text: 'Check off tasks and plan for what could go wrong.' },
];

export default function HomePage() {
  return (
    <>
      <section className="hero card">
        <div className="hero-text">
          <p className="eyebrow">Event planning assistant</p>
          <h1>Plan your event with confidence.</h1>
          <p className="lead">
            EventWise keeps your budget, guest list, tasks and backup plans together, so small and
            medium-sized events stay organized from start to finish.
          </p>
          <Link to="/events/new" className="btn btn-primary">
            + Create an event
          </Link>
        </div>
        <HeroIllustration />
      </section>

      <section className="feature-grid" aria-label="What EventWise can do">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature card">
            <span className="feature-icon" aria-hidden="true">
              {f.icon}
            </span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="section-header">
          <h2>My Events</h2>
        </div>
        <div className="empty-state card">
          <span className="empty-icon" aria-hidden="true">🎉</span>
          <h3>No events yet</h3>
          <p>Create your first event to start planning your budget, guests and tasks.</p>
          <Link to="/events/new" className="btn btn-primary">
            Create your first event
          </Link>
        </div>
      </section>
    </>
  );
}
