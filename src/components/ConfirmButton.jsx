// ConfirmButton: a "Delete" button that asks "Are you sure?" before doing anything.
// First click shows Yes / Cancel. Only "Yes" runs onConfirm.
'use client'; // uses useState, so it must run in the browser

import { useState } from 'react';

export default function ConfirmButton({
  onConfirm,
  label = 'Delete',
  question = 'Delete?',
  className = 'btn btn-danger btn-sm',
  ariaLabel, // optional: a spoken label when the button only shows an icon (e.g. "✕")
}) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" className={className} aria-label={ariaLabel} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }

  return (
    <span className="confirm" role="group" aria-label={question}>
      <span className="confirm-question">{question}</span>
      <button
        type="button"
        className="btn btn-danger-solid btn-sm"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        autoFocus
      >
        Yes
      </button>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}
