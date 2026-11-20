// HomePage ("My Events"): the first page users see.
// Shows the welcome banner and a grid of event cards (or a friendly empty state).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import HeroIllustration from '../components/HeroIllustration.jsx';
import EventCard from '../components/EventCard.jsx';
import BackupPanel from '../components/BackupPanel.jsx';
import { loadEvents, deleteEvent } from '../storage.js';
import { daysUntil } from '../utils.js';
import usePageTitle from '../usePageTitle.js';

const FEATURES = [
  { icon: '📅', title: 'Events', text: 'Name, date, location and budget in one place.' },
  { icon: '💰', title: 'Budget', text: 'Log expenses and see what is left to spend.' },
  { icon: '✉️', title: 'Guests', text: 'Keep a guest list and track every RSVP.' },
  { icon: '✅', title: 'Tasks & Risks', text: 'Check off tasks and plan for what could go wrong.' },
];

// Upcoming events first (soonest at the top), then past events (most recent first).
function sortEvents(events) {
  const upcoming = events.filter((e) => daysUntil(e.date) >= 0);
  const past = events.filter((e) => daysUntil(e.date) < 0);
  upcoming.sort((a, b) => a.date.localeCompare(b.date));
  past.sort((a, b) => b.date.localeCompare(a.date));
  return [...upcoming, ...past];
}

export default function HomePage() {
  usePageTitle('My Events');
  // useState keeps the list of events on screen. We load it once from localStorage.
  const [events, setEvents] = useState(() => loadEvents());

  function handleDelete(eventId) {
    setEvents(deleteEvent(eventId)); // delete from storage, then show the updated list
  }

  const sorted = sortEvents(events);
  const hasEvents = events.length > 0;

  return (
    <>
      <section className={`hero card ${hasEvents ? 'hero-compact' : ''}`}>
        <div className="hero-text">
          <p className="eyebrow">Event planning assistant</p>
          <h1>{hasEvents ? 'Welcome back!' : 'Plan your event with confidence.'}</h1>
          <p className="lead">
            {hasEvents
              ? `You have ${events.length} event${events.length === 1 ? '' : 's'} in progress. Pick one to keep planning, or start something new.`
              : 'EventWise keeps your budget, guest list, tasks and backup plans together, so small and medium-sized events stay organized from start to finish.'}
          </p>
          <Link to="/events/new" className="btn btn-primary">
            + Create an event
          </Link>
        </div>
        <HeroIllustration />
      </section>

      {/* Feature highlights are only shown to new users with no events yet */}
      {!hasEvents && (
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
      )}

      <section>
        <div className="section-header">
          <h2>My Events</h2>
          {hasEvents && <span className="muted">{events.length} total</span>}
        </div>

        {hasEvents ? (
          <div className="event-grid">
            {sorted.map((event) => (
              <EventCard key={event.id} event={event} onDelete={handleDelete} />
            ))}
          </div>
        ) : (
          <div className="empty-state card">
            <span className="empty-icon" aria-hidden="true">🎉</span>
            <h3>No events yet</h3>
            <p>Create your first event to start planning your budget, guests and tasks.</p>
            <Link to="/events/new" className="btn btn-primary">
              Create your first event
            </Link>
          </div>
        )}
      </section>

      <BackupPanel eventCount={events.length} onImported={setEvents} />
    </>
  );
}
