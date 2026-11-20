// App: the shared page layout (header, main area, footer) and the list of routes.
// Each <Route> connects a web address (path) to the page component that should show.
import { Routes, Route } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import HomePage from './pages/HomePage.jsx';
import EventFormPage from './pages/EventFormPage.jsx';
import EventDashboard from './pages/EventDashboard.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <div className="app">
      <ScrollToTop />
      {/* Lets keyboard users jump past the header straight to the page content */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />

      <main id="main-content" className="main container" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/events/new" element={<EventFormPage />} />
          <Route path="/events/:id/edit" element={<EventFormPage />} />
          <Route path="/events/:id" element={<EventDashboard />} />
          {/* "*" matches any address that isn't listed above */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}
