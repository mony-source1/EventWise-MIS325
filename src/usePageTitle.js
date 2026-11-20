// usePageTitle: sets the text shown on the browser tab, e.g. "Spring Gala · EventWise".
// Call it at the top of a page component: usePageTitle('My Events');
import { useEffect } from 'react';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · EventWise` : 'EventWise';
  }, [title]);
}
