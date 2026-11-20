// usePageTitle: sets the browser-tab title from inside a page that runs in the browser,
// e.g. "Spring Gala · EventWise". Used where the title depends on loaded data (an event's name).
// Pages with a fixed title use Next.js `metadata` in their page.jsx file instead.
//
// Passing null leaves the current title alone (useful while data is still loading).
'use client';

import { useEffect } from 'react';

export default function usePageTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} · EventWise`;
  }, [title]);
}
