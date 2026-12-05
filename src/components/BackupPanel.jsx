// BackupPanel: Export / Import / Reset demo data, shown at the bottom of My Events.
//
// Why this matters: right now EventWise saves data only in this browser (mock data in
// localStorage). A backup file lets users keep a copy or move their events to another computer.
//
// Export:          turns all events into JSON text and downloads it as a .json file.
// Import:          reads a .json file, checks it, asks for confirmation, then replaces all events.
// Reset demo data: asks for confirmation, then puts the 3 sample events back.
'use client';

import { useRef, useState } from 'react';
import { DATA_SOURCE, exportData, parseBackup, replaceAllEvents, resetDemoData } from '@/lib/data.js';
import { todayISO } from '@/lib/utils.js';
import Icon from './Icon.jsx';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function BackupPanel({ eventCount, onDataReplaced }) {
  const fileInput = useRef(null); // the hidden <input type="file">
  // What is waiting for the user to confirm:
  //   null, { type: 'import', events, fileName } or { type: 'reset' }
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { tone: 'success' | 'danger', text }

  async function handleExport() {
    setMessage(null);
    try {
      const text = await exportData();
      // Create a temporary download link for the text and click it
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `eventwise-backup-${todayISO()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage({ tone: 'success', text: `Backup downloaded with ${plural(eventCount, 'event')}.` });
    } catch {
      setMessage({ tone: 'danger', text: 'The backup could not be created. Please try again.' });
    }
  }

  // Runs after the user picks a file
  async function handleFileChosen(e) {
    const file = e.target.files[0];
    e.target.value = ''; // allows choosing the same file again later
    if (!file) return;
    setMessage(null);
    try {
      const text = await file.text();
      const events = parseBackup(text); // check the file first, don't save yet
      setConfirm({ type: 'import', events, fileName: file.name });
    } catch (err) {
      setMessage({ tone: 'danger', text: err.message });
    }
  }

  // Runs when the user clicks "Yes" on either confirmation
  async function handleConfirm() {
    setBusy(true);
    try {
      if (confirm.type === 'import') {
        const events = await replaceAllEvents(confirm.events);
        onDataReplaced(events);
        setMessage({
          tone: 'success',
          text: `Imported ${plural(events.length, 'event')} from ${confirm.fileName}.`,
        });
      } else {
        const events = await resetDemoData();
        onDataReplaced(events);
        setMessage({ tone: 'success', text: `Demo data restored: ${plural(events.length, 'sample event')}.` });
      }
    } catch {
      setMessage({ tone: 'danger', text: 'Something went wrong. Your events were not changed.' });
    } finally {
      setConfirm(null);
      setBusy(false);
    }
  }

  return (
    <section className="card panel backup-panel" aria-labelledby="backup-title">
      <div className="backup-text">
        <span className="feature-icon" aria-hidden="true"><Icon name="archive" /></span>
        <div>
          <h2 id="backup-title" className="panel-title">Back up your events</h2>
          <p className="muted">
            {DATA_SOURCE === 'supabase'
              ? 'Your events are saved in your account. '
              : 'Your events are saved in this browser only. '}
            Download a backup file to keep a copy, import one to restore your events, or reset to
            the sample events for a fresh demo.
          </p>
        </div>
      </div>

      {confirm ? (
        <div className="alert alert-warning backup-confirm" role="alert">
          <span>
            {confirm.type === 'import' && eventCount === 0 ? (
              <>
                Import {plural(confirm.events.length, 'event')} from <strong>{confirm.fileName}</strong>?
              </>
            ) : confirm.type === 'import' ? (
              <>
                Replace your {plural(eventCount, 'current event')} with{' '}
                {plural(confirm.events.length, 'event')} from <strong>{confirm.fileName}</strong>?
                This cannot be undone.
              </>
            ) : eventCount === 0 ? (
              <>Load the 3 sample events?</>
            ) : (
              <>
                Replace your {plural(eventCount, 'current event')} with the 3 sample events? Any
                events you added or changed will be removed. This cannot be undone.
              </>
            )}
          </span>
          <span className="backup-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={handleConfirm} disabled={busy}>
              {busy
                ? 'Working…'
                : confirm.type === 'import'
                  ? 'Yes, import'
                  : eventCount === 0
                    ? 'Yes, load them'
                    : 'Yes, reset'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setConfirm(null)}
              disabled={busy}
            >
              Cancel
            </button>
          </span>
        </div>
      ) : (
        <div className="backup-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={eventCount === 0}
            title={eventCount === 0 ? 'Create an event first' : undefined}
          >
            <Icon name="download" /> Export backup
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => fileInput.current.click()}>
            <Icon name="upload" /> Import backup
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setMessage(null);
              setConfirm({ type: 'reset' });
            }}
          >
            <Icon name="refresh" /> Reset demo data
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChosen}
            hidden
          />
        </div>
      )}

      {message && (
        <p className={`alert alert-${message.tone} backup-message`} role="status">
          {message.text}
        </p>
      )}
    </section>
  );
}
