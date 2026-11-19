// Footer: shown at the bottom of every page.
export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <p className="footer-made">Made for MIS325</p>
        <p className="footer-meta">
          EventWise &middot; Washington State University &middot; {year}
        </p>
      </div>
    </footer>
  );
}
