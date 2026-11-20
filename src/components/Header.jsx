// Header: shown at the top of every page. Contains the logo and main navigation.
//
// "use client" tells Next.js this component runs in the browser. It needs to,
// because usePathname() reads the current web address to highlight the active link.
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './Logo.jsx';

export default function Header() {
  const pathname = usePathname(); // e.g. "/" or "/events/new"
  const onMyEvents = pathname === '/';
  const onNewEvent = pathname === '/events/new';

  return (
    <header className="header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="EventWise home">
          <Logo />
          <span className="brand-name">
            Event<span className="brand-accent">Wise</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Main navigation">
          {/* The "active" class highlights the link for the page you are on */}
          <Link
            href="/"
            className={`nav-link ${onMyEvents ? 'active' : ''}`}
            aria-current={onMyEvents ? 'page' : undefined}
          >
            My Events
          </Link>
          <Link
            href="/events/new"
            className="btn btn-primary btn-sm"
            aria-current={onNewEvent ? 'page' : undefined}
          >
            + New Event
          </Link>
        </nav>
      </div>
    </header>
  );
}
