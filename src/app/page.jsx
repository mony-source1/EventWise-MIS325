// Home page ("/").
// M1 (temporary): a simple check that Next.js runs. Step M4 replaces it with "My Events".
export default function Home() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '48px 16px', textAlign: 'center' }}>
      <h1>EventWise</h1>
      <p>Next.js is running. The migration from React + Vite is in progress.</p>
      <p>Made for MIS325</p>
    </main>
  );
}
