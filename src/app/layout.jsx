// Root layout: Next.js wraps EVERY page in this component.
// It replaces the old App.jsx + index.html: the HTML shell, the shared header and footer,
// the "Skip to main content" link and the global styles.
import './globals.css';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';

// Text for the browser tab and search engines.
// "template" adds " · EventWise" after each page's own title, e.g. "My Events · EventWise".
export const metadata = {
  title: {
    default: 'EventWise',
    template: '%s · EventWise',
  },
  description:
    'EventWise - plan small and medium-sized events: budget, guests, tasks and risks in one place.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="app">
          {/* Lets keyboard users jump past the header straight to the page content */}
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
          <Header />

          <main id="main-content" className="main container" tabIndex={-1}>
            {children}
          </main>

          <Footer />
        </div>
      </body>
    </html>
  );
}
