// ProgressBar: a simple horizontal bar that fills up to `percent` (0-100).
// `tone` picks the color: "primary", "success", "warning" or "danger".
export default function ProgressBar({ percent, tone = 'primary', label }) {
  const value = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={`progress-fill progress-${tone}`} style={{ width: `${value}%` }} />
    </div>
  );
}
