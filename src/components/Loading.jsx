// Loading: shown while data is being fetched (now from mock data, later from Supabase).
// role="status" lets screen readers announce "Loading…" politely.
export default function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading card" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
