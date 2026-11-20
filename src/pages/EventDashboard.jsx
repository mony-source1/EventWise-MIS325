// EventDashboard: the main working page for ONE event (/events/:id).
// Top: a banner with the event's details. Below: tabs for Overview, Budget, Guests, Tasks & Risks.
//
// How data flows:
//   - The event is read fresh from storage every time this page draws itself.
//   - Each tab receives the `event` plus a `refresh` function.
//   - When a tab changes something (e.g. adds a guest), it saves to storage and calls refresh(),
//     which makes this page draw again with the new data.
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getEvent, deleteEvent } from '../storage.js';
import { formatDate, formatMoney, countdownLabel, daysUntil } from '../utils.js';
import ConfirmButton from '../components/ConfirmButton.jsx';
import OverviewTab from './tabs/OverviewTab.jsx';
import BudgetTab from './tabs/BudgetTab.jsx';
import GuestsTab from './tabs/GuestsTab.jsx';

// The four tabs. `id` is used in the address, e.g. /events/123?tab=budget
const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'budget', label: 'Budget', icon: '💰' },
  { id: 'guests', label: 'Guests', icon: '✉️' },
  { id: 'tasks', label: 'Tasks & Risks', icon: '✅' },
];

export default function EventDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();

  // The chosen tab is kept in the address (?tab=...) so a page refresh stays on the same tab
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'overview';

  // Calling refresh() changes this number, which tells React to draw the page again
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const event = getEvent(id);

  if (!event) {
    return (
      <div className="empty-state card">
        <span className="empty-icon" aria-hidden="true">🔍</span>
        <h1>Event not found</h1>
        <p>This event may have been deleted, or the link may be wrong.</p>
        <Link to="/" className="btn btn-primary">
          Back to My Events
        </Link>
      </div>
    );
  }

  function openTab(tabId) {
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId });
  }

  function handleDelete() {
    deleteEvent(id);
    navigate('/');
  }

  const days = daysUntil(event.date);
  let chipClass = 'chip chip-on-dark';
  if (days !== null && days < 0) chipClass += ' chip-past';

  return (
    <div className="dashboard">
      <Link to="/" className="back-link">
        ← Back to My Events
      </Link>

      {/* ---------- Event banner ---------- */}
      <section className="event-banner">
        <div className="event-banner-text">
          <span className={chipClass}>{countdownLabel(event.date)}</span>
          <h1>{event.name}</h1>
          <ul className="event-banner-facts">
            <li>📅 {formatDate(event.date)}</li>
            <li>📍 {event.location}</li>
            <li>💵 Budget {formatMoney(event.budget)}</li>
          </ul>
          {event.description && <p className="event-banner-desc">{event.description}</p>}
        </div>
        <div className="event-banner-actions">
          <Link to={`/events/${id}/edit`} className="btn btn-light btn-sm">
            ✏️ Edit details
          </Link>
          <ConfirmButton
            onConfirm={handleDelete}
            label="Delete event"
            question="Delete this event?"
            className="btn btn-ghost-light btn-sm"
          />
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
            <span aria-hidden="true">{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      {/* ---------- Active tab content ---------- */}
      <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
        {activeTab === 'overview' && <OverviewTab event={event} onOpenTab={openTab} />}
        {activeTab === 'budget' && <BudgetTab event={event} refresh={refresh} />}
        {activeTab === 'guests' && <GuestsTab event={event} refresh={refresh} />}
        {activeTab === 'tasks' && <TabPlaceholder name="Tasks & Risks" step={7} />}
      </div>
    </div>
  );
}

// TEMPORARY: shown for tabs that are built in later steps. Removed in Step 7.
function TabPlaceholder({ name, step }) {
  return (
    <div className="empty-state card">
      <span className="empty-icon" aria-hidden="true">🛠️</span>
      <h2>{name}</h2>
      <p>This tab will be built in Step {step} of the development plan.</p>
    </div>
  );
}
