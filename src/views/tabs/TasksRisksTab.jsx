// TasksRisksTab: planning tasks and possible risks for one event.
//
// TASKS: a checklist. Tick a box to mark a task done. Unfinished tasks come first,
//        sorted by due date. Unfinished tasks past their due date are labelled "Overdue".
// RISKS: things that could go wrong, rated by likelihood and impact, each with a backup plan.
//        Risks without a backup plan are highlighted. Risks can be edited or deleted.
//
// Changes go through `save` from the dashboard; `busy` is true while a change is saving.
'use client';

import { useState } from 'react';
import ProgressBar from '@/components/ProgressBar.jsx';
import ConfirmButton from '@/components/ConfirmButton.jsx';
import Icon from '@/components/Icon.jsx';
import { addItem, updateItem, removeItem } from '@/lib/data.js';
import { formatDate, isOverdue, taskSummary, riskSummary, LEVELS } from '@/lib/utils.js';

// Colors for Low / Medium / High labels
const LEVEL_CHIP = { Low: 'chip chip-success', Medium: 'chip chip-warning', High: 'chip chip-danger' };
const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

export default function TasksRisksTab({ event, save, busy }) {
  return (
    <div className="two-columns tasks-layout">
      <TasksPanel event={event} save={save} busy={busy} />
      <RisksPanel event={event} save={save} busy={busy} />
    </div>
  );
}

/* =====================================================================
   TASKS
   ===================================================================== */
function TasksPanel({ event, save, busy }) {
  const [form, setForm] = useState({ title: '', dueDate: '', priority: 'Medium' });
  const [error, setError] = useState('');
  const summary = taskSummary(event.tasks);

  // Unfinished first (by due date, then priority), finished at the bottom
  const tasks = [...event.tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const byDate = (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    if (byDate !== 0) return byDate;
    return (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
  });

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return; // ignore double clicks while saving
    if (!form.title.trim()) {
      setError('Please enter a task.');
      return;
    }
    const saved = await save(() =>
      addItem(event.id, 'tasks', {
        title: form.title.trim(),
        dueDate: form.dueDate,
        priority: form.priority,
        done: false,
      })
    );
    if (saved) {
      setForm({ title: '', dueDate: '', priority: 'Medium' });
      setError('');
    }
  }

  function toggleDone(task) {
    save(() => updateItem(event.id, 'tasks', task.id, { done: !task.done }));
  }

  function handleDelete(taskId) {
    save(() => removeItem(event.id, 'tasks', taskId));
  }

  return (
    <section className="card panel">
      <div className="panel-header">
        <h2 className="panel-title"><Icon name="check" /> Planning tasks</h2>
        <span className="muted">
          {summary.done} of {summary.total} done
        </span>
      </div>
      <ProgressBar percent={summary.percentDone} tone="success" label="Tasks completed" />

      {/* Add task form */}
      <form className="inline-form" onSubmit={handleSubmit} noValidate>
        <div className={`field ${error ? 'field-error' : ''}`}>
          <label htmlFor="task-title">
            New task <span className="required">*</span>
          </label>
          <input
            id="task-title"
            type="text"
            placeholder="e.g. Book the DJ"
            maxLength={100}
            value={form.title}
            onChange={(e) => {
              setForm({ ...form, title: e.target.value });
              setError('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'task-title-error' : undefined}
          />
          {error && <p className="field-message" id="task-title-error">{error}</p>}
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="task-due">Due date</label>
            <input
              id="task-due"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          + Add task
        </button>
      </form>

      {/* Task checklist */}
      {tasks.length === 0 ? (
        <div className="empty-inline">
          <span aria-hidden="true"><Icon name="clipboard" /></span>
          <p>No tasks yet. Add things like "Book venue" or "Order food".</p>
        </div>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => {
            const overdue = isOverdue(task);
            return (
              <li key={task.id} className={`task ${task.done ? 'task-done' : ''} ${overdue ? 'task-overdue' : ''}`}>
                <label className="task-check">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleDone(task)}
                    disabled={busy}
                  />
                  <span className="task-title">{task.title}</span>
                </label>
                <div className="task-meta">
                  {task.priority && <span className={LEVEL_CHIP[task.priority]}>{task.priority}</span>}
                  {task.dueDate && (
                    <span className={overdue ? 'chip chip-danger' : 'chip chip-muted'}>
                      {overdue ? <><Icon name="alert" /> Overdue · </> : <><Icon name="calendar" />{' '}</>}
                      {formatDate(task.dueDate)}
                    </span>
                  )}
                  <ConfirmButton
                    onConfirm={() => handleDelete(task.id)}
                    label={<Icon name="x" />}
                    ariaLabel={`Delete task: ${task.title}`}
                    question="Delete?"
                    className="btn-icon"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* =====================================================================
   RISKS
   ===================================================================== */
const EMPTY_RISK = { description: '', likelihood: 'Medium', impact: 'Medium', backupPlan: '' };

// Higher score = more serious (High+High = 4, Low+Low = 0). Used to sort the list.
const LEVEL_SCORE = { Low: 0, Medium: 1, High: 2 };
const riskScore = (r) => (LEVEL_SCORE[r.likelihood] ?? 1) + (LEVEL_SCORE[r.impact] ?? 1);
const hasPlan = (r) => Boolean((r.backupPlan || '').trim());

function RisksPanel({ event, save, busy }) {
  const [editingId, setEditingId] = useState(null); // which risk is being edited (null = none)
  const summary = riskSummary(event.risks);
  const risks = [...event.risks].sort((a, b) => riskScore(b) - riskScore(a));

  // Both return true if saving worked, so RiskForm knows whether to clear/close
  function handleAdd(values) {
    return save(() => addItem(event.id, 'risks', values));
  }

  async function handleSave(riskId, values) {
    const saved = await save(() => updateItem(event.id, 'risks', riskId, values));
    if (saved) setEditingId(null);
    return saved;
  }

  function handleDelete(riskId) {
    save(() => removeItem(event.id, 'risks', riskId));
  }

  return (
    <section className="card panel">
      <div className="panel-header">
        <h2 className="panel-title"><Icon name="shield" /> Risks & backup plans</h2>
        <span className="muted">
          {summary.total} listed{summary.noPlan > 0 ? ` · ${summary.noPlan} need a plan` : ''}
        </span>
      </div>

      <RiskForm idPrefix="new-risk" submitLabel="+ Add risk" onSubmit={handleAdd} busy={busy} clearAfterSubmit />

      {risks.length === 0 ? (
        <div className="empty-inline">
          <span aria-hidden="true"><Icon name="cloud" /></span>
          <p>No risks yet. Think about weather, late vendors or low turnout.</p>
        </div>
      ) : (
        <ul className="risk-list">
          {risks.map((risk) =>
            editingId === risk.id ? (
              <li key={risk.id} className="risk risk-editing">
                <RiskForm
                  idPrefix={`edit-${risk.id}`}
                  initial={risk}
                  submitLabel="Save"
                  onSubmit={(values) => handleSave(risk.id, values)}
                  onCancel={() => setEditingId(null)}
                  busy={busy}
                />
              </li>
            ) : (
              <li
                key={risk.id}
                className={`risk ${hasPlan(risk) ? '' : 'risk-no-plan'} ${riskScore(risk) >= 3 ? 'risk-serious' : ''}`}
              >
                <div className="risk-top">
                  <p className="risk-title">{risk.description}</p>
                  <div className="risk-levels">
                    <span className={LEVEL_CHIP[risk.likelihood]}>Likelihood: {risk.likelihood}</span>
                    <span className={LEVEL_CHIP[risk.impact]}>Impact: {risk.impact}</span>
                  </div>
                </div>
                {hasPlan(risk) ? (
                  <p className="risk-plan">
                    <strong>Backup plan:</strong> {risk.backupPlan}
                  </p>
                ) : (
                  <p className="risk-plan risk-plan-missing"><Icon name="alert" /> No backup plan yet. Click Edit to add one.</p>
                )}
                <div className="risk-actions">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingId(risk.id)}>
                    Edit
                  </button>
                  <ConfirmButton onConfirm={() => handleDelete(risk.id)} question="Delete risk?" />
                </div>
              </li>
            )
          )}
        </ul>
      )}
    </section>
  );
}

// One form used for both adding a risk and editing one.
function RiskForm({ idPrefix, initial = EMPTY_RISK, submitLabel, onSubmit, onCancel, busy, clearAfterSubmit }) {
  const [form, setForm] = useState({
    description: initial.description || '',
    likelihood: initial.likelihood || 'Medium',
    impact: initial.impact || 'Medium',
    backupPlan: initial.backupPlan || '',
  });
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return; // ignore double clicks while saving
    if (!form.description.trim()) {
      setError('Please describe the risk.');
      return;
    }
    const saved = await onSubmit({
      ...form,
      description: form.description.trim(),
      backupPlan: form.backupPlan.trim(),
    });
    if (saved && clearAfterSubmit) setForm(EMPTY_RISK);
    if (saved) setError('');
  }

  const set = (name) => (e) => {
    setForm({ ...form, [name]: e.target.value });
    if (name === 'description') setError('');
  };

  return (
    <form className="inline-form" onSubmit={handleSubmit} noValidate>
      <div className={`field ${error ? 'field-error' : ''}`}>
        <label htmlFor={`${idPrefix}-desc`}>
          What could go wrong? <span className="required">*</span>
        </label>
        <input
          id={`${idPrefix}-desc`}
          type="text"
          placeholder="e.g. Rain on event day"
          maxLength={120}
          value={form.description}
          onChange={set('description')}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${idPrefix}-desc-error` : undefined}
        />
        {error && <p className="field-message" id={`${idPrefix}-desc-error`}>{error}</p>}
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor={`${idPrefix}-likelihood`}>Likelihood</label>
          <select id={`${idPrefix}-likelihood`} value={form.likelihood} onChange={set('likelihood')}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${idPrefix}-impact`}>Impact</label>
          <select id={`${idPrefix}-impact`} value={form.impact} onChange={set('impact')}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-plan`}>Backup plan</label>
        <textarea
          id={`${idPrefix}-plan`}
          rows={2}
          placeholder="e.g. Reserve the indoor hall as a backup"
          maxLength={300}
          value={form.backupPlan}
          onChange={set('backupPlan')}
        />
      </div>
      <div className="inline-form-actions">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className={`btn btn-primary ${onCancel ? '' : 'btn-block'}`} disabled={busy}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
