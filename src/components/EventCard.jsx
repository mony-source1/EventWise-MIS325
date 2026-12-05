// EventCard: one event in the "My Events" grid.
// Shows the event type's picture and label, a calendar-style date badge, the name, location, countdown and quick stats,
// plus Open / Edit / Delete buttons.
import Link from 'next/link';
import ProgressBar from './ProgressBar.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import Icon from './Icon.jsx';
import EventTypeArt, { EventTypeChip } from './EventTypeArt.jsx';
import {
  parseDate,
  daysUntil,
  countdownLabel,
  formatMoney,
  budgetSummary,
  guestSummary,
  taskSummary,
} from '@/lib/utils.js';

export default function EventCard({ event, onDelete }) {
  const date = parseDate(event.date);
  const days = daysUntil(event.date);
  const budget = budgetSummary(event);
  const guests = guestSummary(event.guests);
  const tasks = taskSummary(event.tasks);

  // Countdown chip color: past = grey, within a week = amber, otherwise teal
  let chipClass = 'chip chip-primary';
  if (days !== null && days < 0) chipClass = 'chip chip-muted';
  else if (days !== null && days <= 7) chipClass = 'chip chip-warning';

  return (
    <article className="event-card card">
      <EventTypeArt type={event.eventType} variant="card" sizes="(max-width: 700px) 100vw, 380px" />

      <div className="event-card-top">
        {date && (
          <div className="date-badge" aria-hidden="true">
            <span className="date-badge-month">
              {date.toLocaleDateString('en-US', { month: 'short' })}
            </span>
            <span className="date-badge-day">{date.getDate()}</span>
          </div>
        )}
        <div className="event-card-title">
          <h3>
            <Link href={`/events/${event.id}`}>{event.name}</Link>
          </h3>
          <p className="muted"><Icon name="pin" /> {event.location}</p>
        </div>
      </div>

      <div className="event-card-chips">
        <EventTypeChip type={event.eventType} />
        <span className={chipClass}>{countdownLabel(event.date)}</span>
      </div>

      <div className="event-card-stat">
        <div className="stat-row">
          <span>Budget</span>
          <span className={budget.overBudget ? 'text-danger' : ''}>
            {formatMoney(budget.spent)} of {formatMoney(budget.budget)}
          </span>
        </div>
        <ProgressBar
          percent={budget.overBudget ? 100 : budget.percentUsed}
          tone={budget.overBudget ? 'danger' : budget.percentUsed >= 80 ? 'warning' : 'primary'}
          label="Budget used"
        />
      </div>

      <div className="event-card-meta">
        <span><Icon name="users" /> {guests.attending} attending</span>
        <span>
          <Icon name="check" /> {tasks.done}/{tasks.total} tasks
        </span>
      </div>

      <div className="event-card-actions">
        <Link href={`/events/${event.id}`} className="btn btn-primary btn-sm">
          Open
        </Link>
        <Link href={`/events/${event.id}/edit`} className="btn btn-secondary btn-sm">
          Edit
        </Link>
        <ConfirmButton onConfirm={() => onDelete(event.id)} question="Delete event?" />
      </div>
    </article>
  );
}
