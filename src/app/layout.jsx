// Root layout: Next.js wraps EVERY page in this component.
// It replaces the old App.jsx + index.html: the HTML shell, the shared header and footer,
// the "Skip to main content" link and the global styles.
//
// AuthProvider keeps track of who is signed in (Supabase mode only), and AuthGate
// protects every page: signed-out visitors are sent to /login. In mock mode both
// simply show the page, exactly as before.
import { Cormorant_Garamond, Jost } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import AuthProvider from '@/components/AuthProvider.jsx';
import AuthGate from '@/components/AuthGate.jsx';

// Fonts: an elegant serif for headings and a clean sans-serif for reading.
// next/font downloads them when the site is BUILT and serves them from EventWise itself,
// so the live site never depends on Google Fonts (or any other site) to load.
const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-serif',
});
const sans = Jost({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-sans',
});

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
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <AuthProvider>
          <div className="app">
            {/* Lets keyboard users jump past the header straight to the page content */}
            <a href="#main-content" className="skip-link">
              Skip to main content
            </a>
            <Header />

            <main id="main-content" className="main container" tabIndex={-1}>
              <AuthGate>{children}</AuthGate>
            </main>

            <Footer />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
