// Shown for any address that doesn't match a page (Next.js uses this file automatically).
import NotFoundPage from '@/views/NotFoundPage.jsx';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return <NotFoundPage />;
}
