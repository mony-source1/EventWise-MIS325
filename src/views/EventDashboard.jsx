// EventDashboard: the main working page for ONE event (/events/[id]).
// Top: a banner with the event's details. Below: tabs for Overview, Budget, Guests, Tasks & Risks.
//
// How data flows:
//   1. When the page opens, it loads the event from the data layer (showing "Loading event…").
//   2. Each tab receives the `event` plus a `save` function.
//   3. When a tab changes something (e.g. adds a guest), it calls
//        save(() => addItem(event.id, 'guests', {...}))
//      save() waits for the data layer, then shows the updated event on screen.
//      If something goes wrong, it shows an error message instead.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { getEvent, deleteEvent } from '@/lib/data.js';
import { formatDate, formatMoney, countdownLabel, daysUntil } from '@/lib/utils.js';
import ConfirmButton from '@/components/ConfirmButton.jsx';
import Loading from '@/components/Loading.jsx';
import MessageCard from '@/components/MessageCard.jsx';
import Icon from '@/components/Icon.jsx';
import EventTypeArt, { EventTypeChip, PhotoCredit } from '@/components/EventTypeArt.jsx';
import usePageTitle from '@/lib/usePageTitle.js';
import OverviewTab from './tabs/OverviewTab.jsx';
import BudgetTab from './tabs/BudgetTab.jsx';
import GuestsTab from './tabs/GuestsTab.jsx';
import TasksRisksTab from './tabs/TasksRisksTab.jsx';

// The four tabs. `id` is used in the address, e.g. /events/123?tab=budget
const TABS = [
  { id: 'overview', label: 'Overview', icon: 'chart' },
  { id: 'budget', label: 'Budget', icon: 'wallet' },
  { id: 'guests', label: 'Guests', icon: 'envelope' },
  { id: 'tasks', label: 'Tasks & Risks', icon: 'check' },
];

export default function EventDashboard() {
  const { id } = useParams();
  const router = useRouter();

  // The chosen tab is kept in the address (?tab=...) so a page refresh stays on the same tab
  const searchParams = useSearchParams();
  const tabInAddress = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === tabInAddress) ? tabInAddress : 'overview';

  // event: undefined = still loading, null = not found, object = the event
  const [event, setEvent] = useState(undefined);
  const [busy, setBusy] = useState(false); // true while a change is being saved
  const [error, setError] = useState('');

  usePageTitle(event ? event.name : event === null ? 'Event not found' : null);

  // Load the event when the page opens (and again if the id in the address changes)
  useEffect(() => {
    setEvent(undefined);
    getEvent(id)
      .then(setEvent)
      .catch(() => setError('This event could not be loaded. Please refresh the page.'));
  }, [id]);

  // Runs a change (add / update / remove), then shows the updated event.
  // Returns true if it worked, so a form knows it can clear itself.
  async function save(change) {
    setBusy(true);
    setError('');
    try {
      const updated = await change();
      setEvent(updated);
      return true;
    } catch {
      setError('That change could not be saved. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (error && event === undefined) {
    return (
      <MessageCard icon={<Icon name="alert" />} title="Something went wrong">
        {error}
      </MessageCard>
    );
  }
  if (event === undefined) return <Loading label="Loading event…" />;
  if (event === null) {
    return (
      <MessageCard icon={<Icon name="search" />} title="Event not found">
        This event may have been deleted, or the link may be wrong.
      </MessageCard>
    );
  }

  function openTab(tabId) {
    // Only the "?tab=..." part of the address changes, so we update it with the browser's own
    // history.replaceState instead of a full Next.js navigation. Next.js keeps useSearchParams()
    // in sync with it, and the page stays exactly where it is (same scroll position and tab title).
    // "replace" (not "push") means the Back button leaves the event instead of stepping through tabs.
    const url = tabId === 'overview' ? `/events/${id}` : `/events/${id}?tab=${tabId}`;
    window.history.replaceState(null, '', url);
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteEvent(id);
      router.push('/');
    } catch {
      setError('This event could not be deleted. Please try again.');
      setBusy(false);
    }
  }

  const days = daysUntil(event.date);
  let chipClass = 'chip chip-on-dark';
  if (days !== null && days < 0) chipClass += ' chip-past';

  return (
    <div className="dashboard">
      <Link href="/" className="back-link">
        ← Back to My Events
      </Link>

      {/* ---------- Event banner ---------- */}
      <section className="event-banner">
        <div className="event-banner-text">
          <div className="event-banner-chips">
            <EventTypeChip type={event.eventType} />
            <span className={chipClass}>{countdownLabel(event.date)}</span>
          </div>
          <h1>{event.name}</h1>
          <ul className="event-banner-facts">
            <li><Icon name="calendar" /> {formatDate(event.date)}</li>
            <li><Icon name="pin" /> {event.location}</li>
            <li><Icon name="coins" /> Budget {formatMoney(event.budget)}</li>
          </ul>
          {event.description && <p className="event-banner-desc">{event.description}</p>}
        </div>
        <div className="event-banner-side">
          <figure className="banner-art">
            <EventTypeArt type={event.eventType} variant="banner" sizes="(max-width: 700px) 120px, 150px" />
            <figcaption className="banner-credit">
              Photo: <PhotoCredit type={event.eventType} />
            </figcaption>
          </figure>
          <div className="event-banner-actions">
            <Link href={`/events/${id}/edit`} className="btn btn-light btn-sm">
              <Icon name="pencil" /> Edit details
            </Link>
            <ConfirmButton
              onConfirm={handleDelete}
              label="Delete event"
              question="Delete this event?"
              className="btn btn-ghost-light btn-sm"
            />
          </div>
        </div>
      </section>

      {/* ---------- Tab bar ---------- */}
      <div className="tabs" role="tablist" aria-label="Event sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            className={`tab ${activeTab === tab.id ? 'tab-active' : ''}`}
            onClick={() => openTab(tab.id)}
          >
            <Icon name={tab.icon} /> {tab.label}
          </button>
        ))}
      </div>

      {/* Error message if a change could not be saved */}
      {error && (
        <p className="alert alert-danger save-error" role="alert">
          {error}
        </p>
      )}

      {/* ---------- Active tab content ---------- */}
      <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
        {activeTab === 'overview' && <OverviewTab event={event} onOpenTab={openTab} />}
        {activeTab === 'budget' && <BudgetTab event={event} save={save} busy={busy} />}
        {activeTab === 'guests' && <GuestsTab event={event} save={save} busy={busy} />}
        {activeTab === 'tasks' && <TasksRisksTab event={event} save={save} busy={busy} />}
      </div>
    </div>
  );
}
