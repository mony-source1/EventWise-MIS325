// Logo: a small calendar-with-checkmark icon drawn with SVG (no image file needed).
// Charcoal page, champagne top band and rings, ivory checkmark.
export default function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="4" width="28" height="26" rx="7" fill="var(--charcoal)" />
      <rect x="2" y="4" width="28" height="8" rx="7" fill="var(--champagne)" />
      <rect x="2" y="9" width="28" height="3" fill="var(--champagne)" />
      <rect x="8" y="1.5" width="3" height="6" rx="1.5" fill="var(--champagne-deep)" />
      <rect x="21" y="1.5" width="3" height="6" rx="1.5" fill="var(--champagne-deep)" />
      <path
        d="M10 20.5l4 4 8-8.5"
        fill="none"
        stroke="var(--bg)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
