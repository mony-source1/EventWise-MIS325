// HeroPhoto: the arched picture frame on the home page banner.
//
// PHOTO SLOT: a realistic rings-and-roses photograph will go here once it has been
// approved (source and license checked). Until then the frame shows a soft
// line drawing of two rings and a rose, so the layout already looks finished.
//
// Everything here is decorative, so screen readers skip it (aria-hidden).
// The floating hearts and sparkles stand still for people who ask for less motion.
export default function HeroPhoto({ compact = false }) {
  return (
    <div className={`hero-photo ${compact ? 'hero-photo-compact' : ''}`} aria-hidden="true">
      <div className="hero-photo-frame">
        <svg className="hero-photo-art" viewBox="0 0 240 300">
          <defs>
            <radialGradient id="heroGlow" cx="50%" cy="42%" r="65%">
              <stop offset="0%" stopColor="#fffdfa" />
              <stop offset="60%" stopColor="var(--primary-soft)" />
              <stop offset="100%" stopColor="#efdcd6" />
            </radialGradient>
            <linearGradient id="heroGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e2cfa8" />
              <stop offset="55%" stopColor="var(--champagne)" />
              <stop offset="100%" stopColor="var(--champagne-deep)" />
            </linearGradient>
          </defs>
          <rect width="240" height="300" fill="url(#heroGlow)" />

          {/* rose: petals spiralling around the center, with a stem and two leaves */}
          <g fill="none" stroke="var(--primary-dark)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M150 120c-4-6 2-13 9-11 8 2 9 13 1 17-9 5-20-3-18-13 2-11 16-17 27-11 12 7 11 25-1 31-14 8-33-1-34-17" />
            <path d="M133 118c-6 2-10 9-8 16" />
            <path d="M176 112c6 5 8 13 5 21" />
            <path d="M154 151c-1 22-6 44-16 66" />
            <path d="M149 178c-12-10-28-9-34 0 10 7 25 7 34 0z" fill="var(--primary-soft)" />
            <path d="M146 196c10-12 26-14 33-6-8 9-23 11-33 6z" fill="var(--primary-soft)" />
          </g>

          {/* two interlocking rings in champagne gold, one with a small stone */}
          <g fill="none" stroke="url(#heroGold)" strokeWidth="5">
            <ellipse cx="86" cy="196" rx="30" ry="31" />
            <ellipse cx="116" cy="206" rx="28" ry="29" />
          </g>
          <path d="M80 160l6-8 6 8-6 6z" fill="#fffdfa" stroke="var(--champagne-deep)" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      </div>

      {/* gently floating hearts and sparkles */}
      <span className="float float-heart float-1">
        <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
      </span>
      <span className="float float-heart float-2">
        <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
      </span>
      <span className="float float-sparkle float-3">
        <svg viewBox="0 0 24 24"><path d="M12 3l1.8 6.2L20 12l-6.2 1.8L12 21l-1.8-7.2L4 12l6.2-2.8z" /></svg>
      </span>
      <span className="float float-sparkle float-4">
        <svg viewBox="0 0 24 24"><path d="M12 3l1.8 6.2L20 12l-6.2 1.8L12 21l-1.8-7.2L4 12l6.2-2.8z" /></svg>
      </span>
    </div>
  );
}
