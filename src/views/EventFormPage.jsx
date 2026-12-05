// EventFormPage: one form used for BOTH creating a new event and editing an existing one.
// - /events/new        -> empty form, "Create event"
// - /events/[id]/edit  -> form filled with the event's details, "Save changes"
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { createEvent, getEvent, updateEvent } from '@/lib/data.js';
import Loading from '@/components/Loading.jsx';
import MessageCard from '@/components/MessageCard.jsx';
import Icon, { EVENT_TYPE_ICONS } from '@/components/Icon.jsx';
import { EVENT_TYPES, DEFAULT_EVENT_TYPE, normalizeEventType, eventTypeLabel } from '@/lib/utils.js';

const EMPTY_FORM = { name: '', eventType: DEFAULT_EVENT_TYPE, date: '', location: '', budget: '', description: '' };

// Checks the form and returns an object of error messages (empty object = no errors).
function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Please enter an event name.';
  if (!form.date) errors.date = 'Please choose a date.';
  if (!form.location.trim()) errors.location = 'Please enter a location.';
  if (form.budget === '') {
    errors.budget = 'Please enter an estimated budget (use 0 if none).';
  } else if (Number.isNaN(Number(form.budget)) || Number(form.budget) < 0) {
    errors.budget = 'Budget must be a number of 0 or more.';
  }
  return errors;
}

// The page itself. `key` makes React start a brand-new, empty form whenever the address
// changes (e.g. going from "Edit event" straight to "+ New Event" in the header).
// Without it, React would reuse the old form and keep the previous event's details.
export default function EventFormPage() {
  const { id } = useParams(); // the event id from the address (only in edit mode)
  return <EventFormLoader key={id || 'new'} id={id} />;
}

// In edit mode, loads the event first (showing "Loading…"), then shows the filled-in form.
// In create mode, shows the empty form straight away.
function EventFormLoader({ id }) {
  const isEditing = Boolean(id);
  // undefined = still loading, null = not found, object = the event
  const [existing, setExisting] = useState(isEditing ? undefined : null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    getEvent(id)
      .then(setExisting)
      .catch(() => setLoadError(true));
  }, [id, isEditing]);

  if (loadError) {
    return (
      <MessageCard icon={<Icon name="alert" />} title="Something went wrong">
        This event could not be loaded. Please refresh the page.
      </MessageCard>
    );
  }
  if (isEditing && existing === undefined) return <Loading label="Loading event…" />;
  if (isEditing && existing === null) {
    return (
      <MessageCard icon={<Icon name="search" />} title="Event not found">
        This event may have been deleted.
      </MessageCard>
    );
  }
  return <EventForm id={id} existing={existing} />;
}

function EventForm({ id, existing }) {
  const router = useRouter(); // used to move to another page after saving
  const isEditing = Boolean(id);

  // Form values start empty (create) or filled with the event's details (edit)
  const [form, setForm] = useState(() =>
    existing
      ? {
          name: existing.name,
          eventType: normalizeEventType(existing.eventType), // older events show 'Other'
          date: existing.date,
          location: existing.location,
          budget: String(existing.budget),
          description: existing.description,
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Runs on every keystroke: updates the one field that changed
  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: undefined }); // clear that field's error
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    if (saving) return; // ignore double clicks while saving
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Move the cursor to the first field with a problem
      document.getElementById(`field-${Object.keys(found)[0]}`)?.focus();
      return;
    }

    const details = {
      name: form.name.trim(),
      eventType: normalizeEventType(form.eventType),
      date: form.date,
      location: form.location.trim(),
      budget: Number(form.budget),
      description: form.description.trim(),
    };

    setSaving(true);
    setSaveError('');
    try {
      if (isEditing) {
        await updateEvent(id, details);
        router.push(`/events/${id}`);
      } else {
        const event = await createEvent(details);
        router.push(`/events/${event.id}`);
      }
    } catch {
      setSaveError('Your event could not be saved. Please try again.');
      setSaving(false);
    }
  }

  // Small helper so every field is written the same way (label, input, error message)
  function field(name, label, input, hint) {
    const error = errors[name];
    return (
      <div className={`field ${error ? 'field-error' : ''}`}>
        <label htmlFor={`field-${name}`}>{label}</label>
        {input({
          id: `field-${name}`,
          name,
          value: form[name],
          onChange: handleChange,
          'aria-invalid': Boolean(error),
          'aria-describedby': error ? `error-${name}` : undefined,
        })}
        {hint && !error && <p className="field-hint">{hint}</p>}
        {error && (
          <p className="field-message" id={`error-${name}`}>
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="form-page">
      <Link href={isEditing ? `/events/${id}` : '/'} className="back-link">
        ← {isEditing ? 'Back to event' : 'Back to My Events'}
      </Link>

      <form className="card form-card" onSubmit={handleSubmit} noValidate>
        <div className="form-header">
          <span className="feature-icon" aria-hidden="true">
            <Icon name={isEditing ? 'pencil' : 'calendar'} />
          </span>
          <div>
            <p className="form-eyebrow">{isEditing ? 'Update the details' : 'Event details'}</p>
            <h1>{isEditing ? 'Edit event' : 'Create a new event'}</h1>
            <p className="muted">
              Fields marked <span className="required">*</span> are required.
            </p>
          </div>
        </div>

        {field(
          'name',
          <>
            Event name <span className="required">*</span>
          </>,
          (props) => <input type="text" placeholder="e.g. Spring Club Banquet" maxLength={80} {...props} />
        )}

        <fieldset className="field type-picker">
          <legend>Event type</legend>
          <div className="type-options">
            {EVENT_TYPES.map((type) => (
              <label key={type} className={`type-option ${form.eventType === type ? 'type-option-selected' : ''}`}>
                <input
                  type="radio"
                  name="eventType"
                  value={type}
                  checked={form.eventType === type}
                  onChange={handleChange}
                />
                <Icon name={EVENT_TYPE_ICONS[type]} />
                <span>{eventTypeLabel(type)}</span>
              </label>
            ))}
          </div>
          <p className="field-hint">Choose the closest match. Other works for anything else, and you can change it later.</p>
        </fieldset>

        <div className="field-row">
          {field(
            'date',
            <>
              Date <span className="required">*</span>
            </>,
            (props) => <input type="date" {...props} />
          )}
          {field(
            'budget',
            <>
              Estimated budget ($) <span className="required">*</span>
            </>,
            (props) => (
              <input type="number" min="0" step="0.01" inputMode="decimal" placeholder="e.g. 1500" {...props} />
            )
          )}
        </div>

        {field(
          'location',
          <>
            Location <span className="required">*</span>
          </>,
          (props) => <input type="text" placeholder="e.g. CUB Senior Ballroom" maxLength={100} {...props} />
        )}

        {field(
          'description',
          'Description',
          (props) => <textarea rows={3} placeholder="What is this event about? (optional)" maxLength={500} {...props} />,
          'Optional - a short note about the event.'
        )}

        {saveError && (
          <p className="alert alert-danger" role="alert">
            {saveError}
          </p>
        )}

        <div className="form-actions">
          <Link href={isEditing ? `/events/${id}` : '/'} className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </div>
  );
}
