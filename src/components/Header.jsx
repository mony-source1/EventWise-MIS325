// Header: shown at the top of every page. Contains the logo and main navigation.
import { Link, NavLink } from 'react-router-dom';
import Logo from './Logo.jsx';

export default function Header() {
  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="EventWise home">
          <Logo />
          <span className="brand-name">
            Event<span className="brand-accent">Wise</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Main navigation">
          {/* NavLink adds the "active" class when you are on that page */}
          <NavLink to="/" end className="nav-link">
            My Events
          </NavLink>
          <NavLink to="/events/new" className="btn btn-primary btn-sm">
            + New Event
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
