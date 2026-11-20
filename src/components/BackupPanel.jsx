// BackupPanel: Export / Import buttons so users can save their data to a file and load it back.
//
// Why this matters: EventWise saves data only in this browser (localStorage).
// A backup file lets users keep a copy, or move their events to another computer.
//
// Export: turns all events into JSON text and downloads it as a .json file.
// Import: reads a .json file, checks it, asks for confirmation, then replaces all current events.
import { useRef, useState } from 'react';
import { exportData, parseBackup, saveEvents } from '../storage.js';
import { todayISO } from '../utils.js';

export default function BackupPanel({ eventCount, onImported }) {
  const fileInput = useRef(null); // the hidden <input type="file">
  const [pending, setPending] = useState(null); // { events, fileName } waiting for confirmation
  const [message, setMessage] = useState(null); // { tone: 'success' | 'danger', text }

  function handleExport() {
    const text = exportData();
    // Create a temporary download link for the text and click it
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eventwise-backup-${todayISO()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage({
      tone: 'success',
      text: `Backup downloaded with ${eventCount} event${eventCount === 1 ? '' : 's'}.`,
    });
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
      setPending({ events, fileName: file.name });
    } catch (err) {
      setMessage({ tone: 'danger', text: err.message });
    }
  }

  function confirmImport() {
    saveEvents(pending.events);
    onImported(pending.events);
    setMessage({
      tone: 'success',
      text: `Imported ${pending.events.length} event${pending.events.length === 1 ? '' : 's'} from ${pending.fileName}.`,
    });
    setPending(null);
  }

  return (
    <section className="card panel backup-panel" aria-labelledby="backup-title">
      <div className="backup-text">
        <span className="feature-icon" aria-hidden="true">💾</span>
        <div>
          <h2 id="backup-title" className="panel-title">Back up your events</h2>
          <p className="muted">
            Your events are saved in this browser only. Download a backup file to keep a copy, or
            import one to restore your events on another computer.
          </p>
        </div>
      </div>

      {pending ? (
        <div className="alert alert-warning backup-confirm" role="alert">
          <span>
            Replace your {eventCount} current event{eventCount === 1 ? '' : 's'} with{' '}
            {pending.events.length} event{pending.events.length === 1 ? '' : 's'} from{' '}
            <strong>{pending.fileName}</strong>? This cannot be undone.
          </span>
          <span className="backup-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={confirmImport}>
              Yes, import
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPending(null)}>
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
            ⬇️ Export backup
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => fileInput.current.click()}>
            ⬆️ Import backup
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
