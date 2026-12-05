// GuestsTab: the guest list for one event.
//  - Headcount tiles (invited, attending, waiting for a reply)
//  - "Add guest" form
//  - Filter buttons: All / Yes / Maybe / No / Pending
//  - Guest table with an RSVP dropdown on each row, plus Delete
// Changes go through `save` from the dashboard; `busy` is true while a change is saving.
'use client';

import { useState } from 'react';
import ConfirmButton from '@/components/ConfirmButton.jsx';
import Icon, { RSVP_ICONS } from '@/components/Icon.jsx';
import { addItem, updateItem, removeItem } from '@/lib/data.js';
import { guestSummary, RSVP_OPTIONS } from '@/lib/utils.js';

const FILTERS = ['All', 'Yes', 'Maybe', 'No', 'Pending'];
const EMPTY_FORM = { name: '', email: '', phone: '', partySize: '1', rsvp: 'Pending' };

// A very simple email check: something@something.something
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function GuestsTab({ event, save, busy }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [filter, setFilter] = useState('All');

  const summary = guestSummary(event.guests);
  // Show guests in alphabetical order, then apply the chosen filter
  const sorted = [...event.guests].sort((a, b) => a.name.localeCompare(b.name));
  const visible = filter === 'All' ? sorted : sorted.filter((g) => g.rsvp === filter);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return; // ignore double clicks while saving
    const found = {};
    if (!form.name.trim()) found.name = "Please enter the guest's name.";
    if (form.email.trim() && !EMAIL_PATTERN.test(form.email.trim())) {
      found.email = 'This email address does not look right.';
    }
    const size = Number(form.partySize);
    if (!Number.isInteger(size) || size < 1 || size > 50) {
      found.partySize = 'Enter a whole number from 1 to 50.';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const saved = await save(() =>
      addItem(event.id, 'guests', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        partySize: size,
        rsvp: form.rsvp,
      })
    );
    if (saved) setForm(EMPTY_FORM);
  }

  function changeRsvp(guestId, rsvp) {
    save(() => updateItem(event.id, 'guests', guestId, { rsvp }));
  }

  function handleDelete(guestId) {
    save(() => removeItem(event.id, 'guests', guestId));
  }

  // Number of guests for each filter button, e.g. "Yes (3)"
  const countFor = (f) => (f === 'All' ? summary.total : summary[f]);

  return (
    <div className="tab-content">
      {/* ---------- Headcount ---------- */}
      <div className="stat-tiles">
        <div className="stat-tile card">
          <span className="stat-label">Invitations</span>
          <span className="stat-value">{summary.total}</span>
          <span className="stat-sub">guests on the list</span>
        </div>
        <div className="stat-tile card stat-tile-good">
          <span className="stat-label">People attending</span>
          <span className="stat-value">{summary.attending}</span>
          <span className="stat-sub">includes party size of "Yes" guests</span>
        </div>
        <div className="stat-tile card stat-tile-warn">
          <span className="stat-label">Waiting for reply</span>
          <span className="stat-value">{summary.Pending}</span>
          <span className="stat-sub">
            {summary.Maybe} maybe · {summary.No} declined
          </span>
        </div>
      </div>

      <div className="two-columns guests-layout">
        {/* ---------- Add guest form ---------- */}
        <form className="card panel" onSubmit={handleSubmit} noValidate>
          <h2 className="panel-title">Add guest</h2>

          <div className={`field ${errors.name ? 'field-error' : ''}`}>
            <label htmlFor="guest-name">
              Name <span className="required">*</span>
            </label>
            <input
              id="guest-name"
              name="name"
              type="text"
              placeholder="e.g. Jordan Lee"
              maxLength={60}
              value={form.name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'guest-name-error' : undefined}
            />
            {errors.name && <p className="field-message" id="guest-name-error">{errors.name}</p>}
          </div>

          <div className={`field ${errors.email ? 'field-error' : ''}`}>
            <label htmlFor="guest-email">Email</label>
            <input
              id="guest-email"
              name="email"
              type="email"
              placeholder="optional"
              maxLength={80}
              value={form.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'guest-email-error' : undefined}
            />
            {errors.email && <p className="field-message" id="guest-email-error">{errors.email}</p>}
          </div>

          <div className="field">
            <label htmlFor="guest-phone">Phone</label>
            <input
              id="guest-phone"
              name="phone"
              type="tel"
              placeholder="optional"
              maxLength={25}
              value={form.phone}
              onChange={handleChange}
            />
          </div>

          <div className="field-row">
            <div className={`field ${errors.partySize ? 'field-error' : ''}`}>
              <label htmlFor="guest-party">Party size</label>
              <input
                id="guest-party"
                name="partySize"
                type="number"
                min="1"
                max="50"
                step="1"
                value={form.partySize}
                onChange={handleChange}
                aria-invalid={Boolean(errors.partySize)}
                aria-describedby={errors.partySize ? 'guest-party-error' : 'guest-party-hint'}
              />
              {errors.partySize ? (
                <p className="field-message" id="guest-party-error">{errors.partySize}</p>
              ) : (
                <p className="field-hint" id="guest-party-hint">Guest + anyone they bring</p>
              )}
            </div>
            <div className="field">
              <label htmlFor="guest-rsvp">RSVP</label>
              <select id="guest-rsvp" name="rsvp" value={form.rsvp} onChange={handleChange}>
                {RSVP_OPTIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            + Add guest
          </button>
        </form>

        {/* ---------- Guest list ---------- */}
        <section className="card panel">
          <div className="panel-header">
            <h2 className="panel-title">Guest list</h2>
            <div className="filter-group" role="group" aria-label="Filter guests by RSVP">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`filter-btn ${filter === f ? 'filter-active' : ''}`}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f !== 'All' && <Icon name={RSVP_ICONS[f]} />}
                  {f} <span className="filter-count">{countFor(f)}</span>
                </button>
              ))}
            </div>
          </div>

          {event.guests.length === 0 ? (
            <div className="empty-inline">
              <span aria-hidden="true"><Icon name="envelope" /></span>
              <p>No guests yet. Add your first guest with the form.</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="empty-inline">
              <span aria-hidden="true"><Icon name="search" /></span>
              <p>No guests with the RSVP "{filter}".</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Guest</th>
                  <th scope="col" className="num">Party</th>
                  <th scope="col">RSVP</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((g) => (
                  <tr key={g.id}>
                    <td data-label="Guest">
                      <div className="guest-cell">
                        <span className="avatar" aria-hidden="true">
                          {g.name.charAt(0).toUpperCase()}
                        </span>
                        <span>
                          <span className="cell-strong">{g.name}</span>
                          {(g.email || g.phone) && (
                            <span className="guest-contact">
                              {[g.email, g.phone].filter(Boolean).join(' · ')}
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td data-label="Party" className="num">{g.partySize}</td>
                    <td data-label="RSVP">
                      {/* symbol + word + color, so the answer never depends on color alone */}
                      <span className={`rsvp-pill rsvp-${g.rsvp}`}>
                        <Icon name={RSVP_ICONS[g.rsvp]} />
                        <select
                          className={`rsvp-select rsvp-${g.rsvp}`}
                          value={g.rsvp}
                          onChange={(e) => changeRsvp(g.id, e.target.value)}
                          aria-label={`RSVP for ${g.name}`}
                        >
                          {RSVP_OPTIONS.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </span>
                    </td>
                    <td className="cell-actions">
                      <ConfirmButton onConfirm={() => handleDelete(g.id)} question="Remove?" label="Remove" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
