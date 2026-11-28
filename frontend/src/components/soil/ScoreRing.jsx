/** Circular 0–100 score indicator drawn with SVG (no chart library needed). */
export function ScoreRing({ score, tone = 'green', size = 132, label }) {
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(Math.max(score, 0), 100) / 100);

  return (
    <div className="score-ring" style={{ width: size, height: size }} role="img" aria-label={`${label ?? ''} ${score}/100`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" className="score-ring__track" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className={`score-ring__value score-ring__value--${tone}`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="score-ring__center">
        <span className="score-ring__score">{score}</span>
        <span className="score-ring__max">/ 100</span>
      </div>
    </div>
  );
}
