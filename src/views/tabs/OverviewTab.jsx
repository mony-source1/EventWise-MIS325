// OverviewTab: a quick summary of the whole event.
//  - Four summary cards (Budget, Guests, Tasks, Risks). Clicking a card opens that tab.
//  - "Needs attention": simple warnings, e.g. over budget or overdue tasks.
//  - "Coming up": the next unfinished tasks, soonest first.
// This tab only shows data, so it doesn't save anything.
'use client';

import ProgressBar from '@/components/ProgressBar.jsx';
import Icon, { RSVP_ICONS } from '@/components/Icon.jsx';
import {
  formatMoney,
  formatDate,
  budgetSummary,
  guestSummary,
  taskSummary,
  riskSummary,
  isOverdue,
} from '@/lib/utils.js';

export default function OverviewTab({ event, onOpenTab }) {
  const budget = budgetSummary(event);
  const guests = guestSummary(event.guests);
  const tasks = taskSummary(event.tasks);
  const risks = riskSummary(event.risks);

  // ---------- Build the "Needs attention" list ----------
  const alerts = [];
  if (budget.overBudget) {
    alerts.push({ tone: 'danger', text: `Over budget by ${formatMoney(-budget.remaining)}.`, tab: 'budget' });
  } else if (budget.budget > 0 && budget.percentUsed >= 80) {
    alerts.push({ tone: 'warning', text: `${budget.percentUsed}% of the budget is already spent.`, tab: 'budget' });
  }
  if (tasks.overdue > 0) {
    alerts.push({ tone: 'danger', text: `${tasks.overdue} task${tasks.overdue === 1 ? ' is' : 's are'} overdue.`, tab: 'tasks' });
  }
  if (risks.noPlan > 0) {
    alerts.push({ tone: 'warning', text: `${risks.noPlan} risk${risks.noPlan === 1 ? ' has' : 's have'} no backup plan yet.`, tab: 'tasks' });
  }
  if (guests.Pending > 0) {
    alerts.push({ tone: 'info', text: `${guests.Pending} guest${guests.Pending === 1 ? ' has' : 's have'} not replied yet.`, tab: 'guests' });
  }

  // ---------- Next 3 unfinished tasks (tasks with a due date first) ----------
  const upcoming = event.tasks
    .filter((t) => !t.done)
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
    .slice(0, 3);

  return (
    <div className="overview">
      <div className="summary-grid">
        {/* Budget card */}
        <SummaryCard icon="wallet" title="Budget" onClick={() => onOpenTab('budget')}>
          <p className="summary-big">
            {formatMoney(budget.spent)}
            <span className="summary-small"> spent</span>
          </p>
          <ProgressBar
            percent={budget.overBudget ? 100 : budget.percentUsed}
            tone={budget.overBudget ? 'danger' : budget.percentUsed >= 80 ? 'warning' : 'primary'}
            label="Budget used"
          />
          <p className={`summary-note ${budget.overBudget ? 'text-danger' : ''}`}>
            {budget.overBudget
              ? `${formatMoney(-budget.remaining)} over budget`
              : `${formatMoney(budget.remaining)} remaining of ${formatMoney(budget.budget)}`}
          </p>
        </SummaryCard>

        {/* Guests card */}
        <SummaryCard icon="envelope" title="Guests" onClick={() => onOpenTab('guests')}>
          <p className="summary-big">
            {guests.attending}
            <span className="summary-small"> attending</span>
          </p>
          <div className="rsvp-pills">
            <span className="chip chip-success"><Icon name={RSVP_ICONS.Yes} /> Yes {guests.Yes}</span>
            <span className="chip chip-warning"><Icon name={RSVP_ICONS.Maybe} /> Maybe {guests.Maybe}</span>
            <span className="chip chip-danger"><Icon name={RSVP_ICONS.No} /> No {guests.No}</span>
            <span className="chip chip-muted"><Icon name={RSVP_ICONS.Pending} /> Pending {guests.Pending}</span>
          </div>
        </SummaryCard>

        {/* Tasks card */}
        <SummaryCard icon="check" title="Tasks" onClick={() => onOpenTab('tasks')}>
          <p className="summary-big">
            {tasks.done}
            <span className="summary-small"> of {tasks.total} done</span>
          </p>
          <ProgressBar percent={tasks.percentDone} tone="success" label="Tasks completed" />
          <p className={`summary-note ${tasks.overdue > 0 ? 'text-danger' : ''}`}>
            {tasks.total === 0
              ? 'No tasks yet'
              : tasks.overdue > 0
                ? `${tasks.overdue} overdue`
                : `${tasks.percentDone}% complete`}
          </p>
        </SummaryCard>

        {/* Risks card */}
        <SummaryCard icon="shield" title="Risks" onClick={() => onOpenTab('tasks')}>
          <p className="summary-big">
            {risks.total}
            <span className="summary-small"> listed</span>
          </p>
          <p className="summary-note">
            {risks.total === 0
              ? 'No risks recorded yet'
              : risks.noPlan > 0
                ? `${risks.noPlan} without a backup plan`
                : <>Every risk has a backup plan <Icon name="heart" /></>}
          </p>
          {risks.high > 0 && <span className="chip chip-danger">{risks.high} high</span>}
        </SummaryCard>
      </div>

      <div className="overview-columns">
        {/* Needs attention */}
        <section className="card panel">
          <h2 className="panel-title">Needs attention</h2>
          {alerts.length === 0 ? (
            <p className="muted panel-empty"><Icon name="sparkles" /> Everything looks on track.</p>
          ) : (
            <ul className="alert-list">
              {alerts.map((a) => (
                <li key={a.text} className={`alert alert-${a.tone}`}>
                  <span className="alert-text">
                    <Icon name={a.tone === 'info' ? 'info' : 'alert'} /> {a.text}
                  </span>
                  <button type="button" className="link-button" onClick={() => onOpenTab(a.tab)}>
                    View
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Coming up */}
        <section className="card panel">
          <h2 className="panel-title">Coming up</h2>
          {upcoming.length === 0 ? (
            <p className="muted panel-empty">
              {event.tasks.length === 0 ? 'No tasks yet.' : 'All tasks are done!'}{' '}
              <button type="button" className="link-button" onClick={() => onOpenTab('tasks')}>
                {event.tasks.length === 0 ? 'Add a task' : 'View tasks'}
              </button>
            </p>
          ) : (
            <ul className="upcoming-list">
              {upcoming.map((t) => (
                <li key={t.id}>
                  <span className="upcoming-title">{t.title}</span>
                  {t.dueDate ? (
                    <span className={isOverdue(t) ? 'chip chip-danger' : 'chip chip-muted'}>
                      {isOverdue(t) ? 'Overdue · ' : ''}
                      {formatDate(t.dueDate)}
                    </span>
                  ) : (
                    <span className="chip chip-muted">No due date</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

// One summary card. The title is a button (works with mouse AND keyboard);
// CSS stretches its click area over the whole card, so clicking anywhere opens the tab.
function SummaryCard({ icon, title, onClick, children }) {
  return (
    <div className="summary-card card">
      <div className="summary-head">
        <span className="summary-icon" aria-hidden="true">
          <Icon name={icon} />
        </span>
        <button type="button" className="summary-title" onClick={onClick}>
          {title}
        </button>
        <span className="summary-arrow" aria-hidden="true">→</span>
      </div>
      {children}
    </div>
  );
}
