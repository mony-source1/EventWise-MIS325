// HeroIllustration: a decorative event-planning picture (calendar, checklist, balloons)
// drawn with SVG shapes. It is purely visual, so screen readers skip it (aria-hidden).
export default function HeroIllustration() {
  return (
    <svg className="hero-art" viewBox="0 0 320 240" aria-hidden="true">
      {/* soft background blob */}
      <ellipse cx="165" cy="128" rx="140" ry="100" fill="var(--primary-soft)" />

      {/* calendar card */}
      <g transform="translate(70 52)">
        <rect width="150" height="136" rx="14" fill="#fff" stroke="var(--border)" />
        <rect width="150" height="34" rx="14" fill="var(--primary)" />
        <rect y="20" width="150" height="14" fill="var(--primary)" />
        <rect x="30" y="-8" width="8" height="20" rx="4" fill="var(--primary-darker)" />
        <rect x="112" y="-8" width="8" height="20" rx="4" fill="var(--primary-darker)" />
        {/* calendar day grid */}
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3, 4].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={14 + col * 26}
              y={46 + row * 21}
              width="18"
              height="13"
              rx="3"
              fill={row === 1 && col === 3 ? 'var(--accent)' : 'var(--surface-muted)'}
            />
          ))
        )}
      </g>

      {/* checklist card */}
      <g transform="translate(196 118)">
        <rect width="96" height="84" rx="12" fill="#fff" stroke="var(--border)" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(12 ${16 + i * 22})`}>
            <rect width="13" height="13" rx="4" fill={i < 2 ? 'var(--success)' : 'var(--surface-muted)'} />
            {i < 2 && (
              <path d="M3 6.5l2.5 2.5 4.5-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            )}
            <rect x="20" y="3" width={i === 1 ? 40 : 52} height="7" rx="3.5" fill="var(--border)" />
          </g>
        ))}
      </g>

      {/* balloons */}
      <g>
        <path d="M44 96 q6 30 -2 58" fill="none" stroke="var(--text-muted)" strokeWidth="1.2" />
        <ellipse cx="44" cy="80" rx="16" ry="19" fill="var(--accent)" />
        <path d="M66 110 q-4 26 6 46" fill="none" stroke="var(--text-muted)" strokeWidth="1.2" />
        <ellipse cx="66" cy="96" rx="13" ry="16" fill="var(--lavender)" />
      </g>

      {/* confetti */}
      <circle cx="250" cy="44" r="5" fill="var(--accent)" />
      <circle cx="282" cy="78" r="4" fill="var(--lavender)" />
      <rect x="236" y="70" width="8" height="8" rx="2" fill="var(--warning)" transform="rotate(20 240 74)" />
      <circle cx="110" cy="26" r="4" fill="var(--success)" />
      <rect x="28" y="182" width="8" height="8" rx="2" fill="var(--primary)" transform="rotate(-15 32 186)" />
    </svg>
  );
}
