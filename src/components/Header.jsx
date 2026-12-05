// Header: shown at the top of every page. Contains the logo and main navigation.
//
// "use client" tells Next.js this component runs in the browser. It needs to,
// because usePathname() reads the current web address to highlight the active link.
//
// In Supabase mode it also shows the signed-in user's email and a Sign out button,
// and hides the navigation while nobody is signed in. Mock mode looks exactly as before.
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './Logo.jsx';
import { useAuth } from './AuthProvider.jsx';
import Icon from './Icon.jsx';

export default function Header() {
  const pathname = usePathname(); // e.g. "/" or "/events/new"
  const auth = useAuth();
  const onMyEvents = pathname === '/';
  const onNewEvent = pathname === '/events/new';

  const showNav = auth.mode === 'mock' || auth.status === 'signedIn';
  const showAccount = auth.mode === 'supabase' && auth.status === 'signedIn';

  return (
    <header className="header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="EventWise home">
          <Logo />
          <span className="brand-name">
            Event<span className="brand-accent">Wise</span>
          </span>
        </Link>

        {showNav && (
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
            {showAccount && <AccountMenu email={auth.user?.email ?? ''} onSignOut={auth.signOut} />}
          </nav>
        )}
      </div>
    </header>
  );
}

// The signed-in user's email and the Sign out button.
function AccountMenu({ email, onSignOut }) {
  const [state, setState] = useState('idle'); // 'idle' | 'busy' | 'failed'

  async function handleSignOut() {
    setState('busy');
    try {
      await onSignOut(); // AuthGate then takes the user to the sign-in page
    } catch {
      setState('failed');
      setTimeout(() => setState('idle'), 3000);
    }
  }

  return (
    <div className="account">
      <span className="account-email" title={email}>
        <Icon name="user" /> <span className="sr-only">Signed in as </span>
        {email}
      </span>
      <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut} disabled={state === 'busy'}>
        {state === 'busy' ? 'Signing out…' : state === 'failed' ? 'Try again' : 'Sign out'}
      </button>
    </div>
  );
}
