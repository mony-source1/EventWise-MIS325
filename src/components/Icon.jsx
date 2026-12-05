// Icon: EventWise's own set of fine line icons (no extra package, nothing loaded from the internet).
//
//   <Icon name="calendar" />             decorative: hidden from screen readers (the text next to it says it)
//   <Icon name="alert" label="Warning" /> meaningful on its own: announced as "Warning"
//
// Icons are 1em by default, so they automatically match the size of the text around them.
// They use "currentColor", so they take the color of the text or button they sit in.

const PATHS = {
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 8.5V7a2.5 2.5 0 0 1 2.5-2.5h10.5V8" />
      <rect x="3.5" y="8" width="17" height="12" rx="2.5" />
      <path d="M16.5 14h.01" />
    </>
  ),
  envelope: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m4 7.5 8 5.5 8-5.5" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.3 12.3 2.6 2.6 4.9-5.4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.2 19 6v5.4c0 4.4-3 8-7 9.4-4-1.4-7-5-7-9.4V6z" />
      <path d="m9.3 12 1.9 1.9 3.6-3.8" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.6-3.2 2.9-5 5.5-5s4.9 1.8 5.5 5M15.6 5.6a3 3 0 0 1 0 5.8M17.3 14.8c1.8.6 2.9 2.2 3.2 4.7" />
    </>
  ),
  alert: (
    <>
      <path d="M10.6 4.6 3.4 17.5A1.6 1.6 0 0 0 4.8 20h14.4a1.6 1.6 0 0 0 1.4-2.5L13.4 4.6a1.6 1.6 0 0 0-2.8 0z" />
      <path d="M12 9.5v4.2M12 16.8h.01" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" />
      <path d="M9 8h6M9 11.5h6M9 15h3.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.3-4.3" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  chart: (
    <>
      <path d="M4 4v16h16" />
      <path d="M8.5 16v-4M12.5 16V8M16.5 16v-6" />
    </>
  ),
  coins: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M14.7 9.4c-.5-.9-1.5-1.4-2.7-1.4-1.6 0-2.7.8-2.7 2s1.1 1.7 2.7 2.1 2.8.9 2.8 2.2-1.2 2-2.8 2c-1.4 0-2.4-.6-2.9-1.6M12 6.4V8M12 16.3v1.6" />
    </>
  ),
  x: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" />,
  upload: <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14" />,
  refresh: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" />,
  archive: (
    <>
      <rect x="3.5" y="4" width="17" height="4.5" rx="1.3" />
      <path d="M5 8.5v9A2 2 0 0 0 7 19.5h10a2 2 0 0 0 2-2v-9M10 12.5h4" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 7.6-1.7" />
    </>
  ),
  inbox: (
    <>
      <path d="M3.5 10.5 12 4.5l8.5 6V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z" />
      <path d="m4 11 8 5.5 8-5.5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.3 8.7-2 4.6-4.6 2 2-4.6z" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="M11 3.5l1.6 4.4 4.4 1.6-4.4 1.6L11 15.5l-1.6-4.4L5 9.5l4.4-1.6z" />
      <path d="M18 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </>
  ),
  heart: <path d="M12 19.5s-7.5-4.4-7.5-9.9A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.4c0 5.5-7.5 9.9-7.5 9.9z" />,
  clipboard: (
    <>
      <rect x="5" y="4.5" width="14" height="16.5" rx="2.5" />
      <path d="M9 3h6v3H9zM8.5 11h7M8.5 15h5" />
    </>
  ),
  cloud: <path d="M7.2 18.5h9.6a4 4 0 0 0 .6-7.95 5.5 5.5 0 0 0-10.65 1.4A3.3 3.3 0 0 0 7.2 18.5z" />,
  question: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.6a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 16.9h.01" />
    </>
  ),
  'x-circle': (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.2M12 7.8h.01" />
    </>
  ),
  rings: (
    <>
      <circle cx="9" cy="14" r="5.5" />
      <circle cx="15" cy="14" r="5.5" />
      <path d="m10.5 5 1.5-2 1.5 2-1.5 1.8z" />
    </>
  ),
  'grad-cap': (
    <>
      <path d="M2.5 9.5 12 5l9.5 4.5L12 14z" />
      <path d="M6.5 11.5V16c1.5 1.5 3.5 2.2 5.5 2.2s4-.7 5.5-2.2v-4.5M21.5 9.5v5" />
    </>
  ),
  cake: (
    <>
      <rect x="4" y="11" width="16" height="9" rx="2" />
      <path d="M4 15c1.5 1 3 1 4 0s2.5-1 4 0 2.5 1 4 0 2.5-1 4 0M12 11V7.5M12 4.2c.8.8.8 1.8 0 2.4-.8-.6-.8-1.6 0-2.4" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" />
      <path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17M11 12.5v1.5h2v-1.5" />
    </>
  ),
};

// One symbol per RSVP answer, so the answer is never shown by color alone.
export const RSVP_ICONS = { Yes: 'check', Maybe: 'question', No: 'x-circle', Pending: 'clock' };

// One symbol per event type (shown next to the type's name, never instead of it).
export const EVENT_TYPE_ICONS = {
  Wedding: 'rings',
  Graduation: 'grad-cap',
  Birthday: 'cake',
  Business: 'briefcase',
  Other: 'sparkles',
};

export default function Icon({ name, label, className = '', strokeWidth = 1.6, size = '1em' }) {
  const shape = PATHS[name];
  if (!shape) return null;
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {shape}
    </svg>
  );
}
