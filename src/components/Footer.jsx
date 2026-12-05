// Footer: shown at the bottom of every page.
import Logo from './Logo.jsx';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer-inner">
        {/* a thin champagne line with a small heart in the middle */}
        <div className="footer-ornament" aria-hidden="true">
          <span />
          <svg viewBox="0 0 24 24">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
          </svg>
          <span />
        </div>
        <p className="footer-brand">
          <Logo size={24} />
          <span>
            Event<span className="brand-accent">Wise</span>
          </span>
        </p>
        <p className="footer-made">Made for MIS325</p>
        <p className="footer-meta">
          EventWise &middot; Washington State University &middot; {year}
        </p>
      </div>
    </footer>
  );
}
