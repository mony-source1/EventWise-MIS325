// ScrollToTop: jumps back to the top of the page whenever the user moves to a different page.
// (Without this, opening an event from the bottom of the list would keep you scrolled down.)
// Switching tabs on the same event (?tab=...) does NOT scroll, because the path stays the same.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null; // this component shows nothing on screen
}
