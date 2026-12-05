// BudgetTab: track spending for one event.
//  - Totals: estimated budget, total spent, remaining (red + warning when over budget)
//  - "Add expense" form
//  - Spending by category (simple bars, no chart library)
//  - Expense table with Delete
// Changes go through `save` from the dashboard; `busy` is true while a change is saving.
'use client';

import { useState } from 'react';
import ProgressBar from '@/components/ProgressBar.jsx';
import ConfirmButton from '@/components/ConfirmButton.jsx';
import Icon from '@/components/Icon.jsx';
import { addItem, removeItem } from '@/lib/data.js';
import {
  formatMoney,
  formatDate,
  todayISO,
  budgetSummary,
  spendingByCategory,
  EXPENSE_CATEGORIES,
} from '@/lib/utils.js';

// One quiet color per category (champagne, sage, blush, muted teal, taupe, stone),
// used for the dots, the category bars and the chip tints. The category NAME is always
// shown next to the color, so nothing depends on color alone.
const CATEGORY_COLORS = {
  Venue: '#c9ae7c',
  'Food & Drink': '#a9b49a',
  Decorations: '#d4b2a7',
  Entertainment: '#6f9890',
  Supplies: '#b3a594',
  Other: '#9e9a93',
};
const DEFAULT_CATEGORY_COLOR = '#9e9a93';

const emptyForm = () => ({ description: '', category: 'Venue', amount: '', date: todayISO() });

export default function BudgetTab({ event, save, busy }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const budget = budgetSummary(event);
  const categories = spendingByCategory(event.expenses);
  // Newest expenses first
  const expenses = [...event.expenses].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return; // ignore double clicks while saving
    const found = {};
    if (!form.description.trim()) found.description = 'Please describe the expense.';
    if (form.amount === '' || Number.isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      found.amount = 'Enter an amount greater than 0.';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const saved = await save(() =>
      addItem(event.id, 'expenses', {
        description: form.description.trim(),
        category: form.category,
        amount: Math.round(Number(form.amount) * 100) / 100, // keep 2 decimal places
        date: form.date,
      })
    );
    if (saved) setForm(emptyForm()); // clear the form for the next expense
  }

  function handleDelete(expenseId) {
    save(() => removeItem(event.id, 'expenses', expenseId));
  }

  return (
    <div className="tab-content">
      {/* ---------- Totals ---------- */}
      <div className="stat-tiles">
        <div className="stat-tile card">
          <span className="stat-label">Estimated budget</span>
          <span className="stat-value">{formatMoney(budget.budget)}</span>
        </div>
        <div className="stat-tile card">
          <span className="stat-label">Total spent</span>
          <span className="stat-value">{formatMoney(budget.spent)}</span>
          <span className="stat-sub">
            {event.expenses.length} expense{event.expenses.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className={`stat-tile card ${budget.overBudget ? 'stat-tile-danger' : 'stat-tile-good'}`}>
          <span className="stat-label">Remaining</span>
          <span className="stat-value">{formatMoney(budget.remaining)}</span>
          <span className="stat-sub">
            {budget.overBudget
              ? <><Icon name="alert" /> Over budget</>
              : budget.budget > 0
                ? `${100 - budget.percentUsed}% left`
                : 'No budget set'}
          </span>
        </div>
      </div>

      <div className="card panel">
        <div className="stat-row">
          <span>Budget used</span>
          <span className={budget.overBudget ? 'text-danger' : ''}>
            {budget.budget > 0 ? `${Math.round((budget.spent / budget.budget) * 100)}%` : '—'}
          </span>
        </div>
        <ProgressBar
          percent={budget.overBudget ? 100 : budget.percentUsed}
          tone={budget.overBudget ? 'danger' : budget.percentUsed >= 80 ? 'warning' : 'primary'}
          label="Budget used"
        />
        {budget.overBudget && (
          <p className="alert alert-danger budget-warning">
            You are {formatMoney(-budget.remaining)} over budget. Consider removing an expense or
            raising the estimated budget.
          </p>
        )}
      </div>

      <div className="two-columns">
        {/* ---------- Add expense form ---------- */}
        <form className="card panel" onSubmit={handleSubmit} noValidate>
          <h2 className="panel-title">Add expense</h2>

          <div className={`field ${errors.description ? 'field-error' : ''}`}>
            <label htmlFor="exp-description">
              Description <span className="required">*</span>
            </label>
            <input
              id="exp-description"
              name="description"
              type="text"
              placeholder="e.g. Ballroom rental"
              maxLength={80}
              value={form.description}
              onChange={handleChange}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'exp-description-error' : undefined}
            />
            {errors.description && (
              <p className="field-message" id="exp-description-error">{errors.description}</p>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="exp-category">Category</label>
              <select id="exp-category" name="category" value={form.category} onChange={handleChange}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className={`field ${errors.amount ? 'field-error' : ''}`}>
              <label htmlFor="exp-amount">
                Amount ($) <span className="required">*</span>
              </label>
              <input
                id="exp-amount"
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                placeholder="e.g. 250"
                value={form.amount}
                onChange={handleChange}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'exp-amount-error' : undefined}
              />
              {errors.amount && <p className="field-message" id="exp-amount-error">{errors.amount}</p>}
            </div>
          </div>

          <div className="field">
            <label htmlFor="exp-date">Date</label>
            <input id="exp-date" name="date" type="date" value={form.date} onChange={handleChange} />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            + Add expense
          </button>
        </form>

        {/* ---------- Spending by category ---------- */}
        <section className="card panel">
          <h2 className="panel-title">Spending by category</h2>
          {categories.length === 0 ? (
            <p className="muted panel-empty">Add an expense to see where your money goes.</p>
          ) : (
            <ul className="category-list">
              {categories.map(({ category, total }) => {
                const share = budget.spent > 0 ? Math.round((total / budget.spent) * 100) : 0;
                return (
                  <li key={category}>
                    <div className="stat-row">
                      <span className="category-name">
                        <span className="dot" style={{ background: CATEGORY_COLORS[category] || DEFAULT_CATEGORY_COLOR }} />
                        {category}
                      </span>
                      <span>
                        {formatMoney(total)} <span className="muted">· {share}%</span>
                      </span>
                    </div>
                    <div className="progress">
                      <div
                        className="progress-fill"
                        style={{ width: `${share}%`, background: CATEGORY_COLORS[category] || DEFAULT_CATEGORY_COLOR }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* ---------- Expense table ---------- */}
      <section className="card panel">
        <h2 className="panel-title">Expenses</h2>
        {expenses.length === 0 ? (
          <div className="empty-inline">
            <span aria-hidden="true"><Icon name="receipt" /></span>
            <p>No expenses yet. Use the form above to add your first one.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Description</th>
                <th scope="col">Category</th>
                <th scope="col" className="num">Amount</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((exp) => (
                <tr key={exp.id}>
                  <td data-label="Date" className="cell-nowrap">{exp.date ? formatDate(exp.date) : '—'}</td>
                  <td data-label="Description" className="cell-strong">{exp.description}</td>
                  <td data-label="Category">
                    <span
                      className="chip"
                      style={{
                        background: `${CATEGORY_COLORS[exp.category] || DEFAULT_CATEGORY_COLOR}2e`,
                        color: 'var(--text)',
                      }}
                    >
                      {exp.category}
                    </span>
                  </td>
                  <td data-label="Amount" className="num cell-strong">{formatMoney(exp.amount)}</td>
                  <td className="cell-actions">
                    <ConfirmButton onConfirm={() => handleDelete(exp.id)} question="Delete?" />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3}>Total</td>
                <td className="num">{formatMoney(budget.spent)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </section>
    </div>
  );
}
