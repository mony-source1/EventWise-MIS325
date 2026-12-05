// HomePage ("My Events"): the first page users see.
// Shows the welcome banner and a grid of event cards (or a friendly empty state).
//
// "use client": this page runs in the browser, because it loads data and reacts to clicks.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import HeroIllustration from '@/components/HeroIllustration.jsx';
import EventCard from '@/components/EventCard.jsx';
import Loading from '@/components/Loading.jsx';
import Icon from '@/components/Icon.jsx';
import BackupPanel from '@/components/BackupPanel.jsx';
import { getEvents, deleteEvent } from '@/lib/data.js';
import { daysUntil } from '@/lib/utils.js';

const FEATURES = [
  { icon: 'calendar', title: 'Events', text: 'Name, date, location and budget in one place.' },
  { icon: 'wallet', title: 'Budget', text: 'Log expenses and see what is left to spend.' },
  { icon: 'envelope', title: 'Guests', text: 'Keep a guest list and track every RSVP.' },
  { icon: 'check', title: 'Tasks & Risks', text: 'Check off tasks and plan for what could go wrong.' },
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
  // events is null while loading, then the list of events
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  // Load the events once, when the page first appears
  useEffect(() => {
    getEvents()
      .then(setEvents)
      .catch(() => setError('Your events could not be loaded. Please refresh the page.'));
  }, []);

  async function handleDelete(eventId) {
    try {
      await deleteEvent(eventId); // wait until it is deleted...
      setEvents((current) => current.filter((e) => e.id !== eventId)); // ...then remove its card
    } catch {
      setError('That event could not be deleted. Please try again.');
    }
  }

  const loading = events === null;
  const hasEvents = !loading && events.length > 0;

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
          <Link href="/events/new" className="btn btn-primary">
            + Create an event
          </Link>
        </div>
        <HeroIllustration />
      </section>

      {/* Feature highlights are only shown to new users with no events yet */}
      {!loading && !hasEvents && (
        <section className="feature-grid" aria-label="What EventWise can do">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature card">
              <span className="feature-icon" aria-hidden="true">
                <Icon name={f.icon} />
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

        {error && (
          <p className="alert alert-danger" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          !error && <Loading label="Loading your events…" />
        ) : hasEvents ? (
          <div className="event-grid">
            {sortEvents(events).map((event) => (
              <EventCard key={event.id} event={event} onDelete={handleDelete} />
            ))}
          </div>
        ) : (
          <div className="empty-state card">
            <span className="empty-icon" aria-hidden="true"><Icon name="sparkles" /></span>
            <h3>No events yet</h3>
            <p>Create your first event to start planning your budget, guests and tasks.</p>
            <Link href="/events/new" className="btn btn-primary">
              Create your first event
            </Link>
          </div>
        )}
      </section>

      {/* Export / Import / Reset demo data (shown once the events have loaded) */}
      {!loading && <BackupPanel eventCount={events.length} onDataReplaced={setEvents} />}
    </>
  );
}
