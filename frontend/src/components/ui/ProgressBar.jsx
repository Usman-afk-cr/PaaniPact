/**
 * Horizontal progress bar (0–100).
 * @param {'green'|'yellow'|'blue'|'red'} tone
 */
export function ProgressBar({ value, tone = 'green', label, showValue = false, size = 'md' }) {
  const clamped = Math.min(Math.max(Number(value) || 0, 0), 100);
  return (
    <div className="progress-wrap">
      {(label || showValue) && (
        <div className="progress__meta">
          {label && <span>{label}</span>}
          {showValue && <span className="fw-600">{Math.round(clamped)}%</span>}
        </div>
      )}
      <div
        className={`progress progress--${size}`}
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || undefined}
      >
        <div className={`progress__bar tone-bg--${tone}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
