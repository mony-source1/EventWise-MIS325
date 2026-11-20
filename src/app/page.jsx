// Home page ("/").
// M2 (temporary): shows that the shared layout and styles work. Step M4 replaces it with "My Events".
// The " · EventWise" title ending from layout.jsx only applies to pages in subfolders,
// so the home page writes its full title itself.
export const metadata = { title: { absolute: 'My Events · EventWise' } };

export default function Home() {
  return (
    <div className="empty-state card">
      <span className="empty-icon" aria-hidden="true">🛠️</span>
      <h1>Moving to Next.js</h1>
      <p>
        The header, footer and styles are now running on Next.js. The My Events page returns in
        step M4 of the migration plan.
      </p>
    </div>
  );
}
