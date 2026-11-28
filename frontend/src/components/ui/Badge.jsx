import { BADGE_VARIANTS, label } from '../../utils/constants';

/**
 * Small coloured label for statuses.
 *   <Badge value="Pending" />            → colour + text picked from the value
 *   <Badge variant="green">Text</Badge>  → custom text
 */
export function Badge({ value, variant, dot = false, children, className = '' }) {
  const resolved = variant || BADGE_VARIANTS[value] || BADGE_VARIANTS[children] || 'neutral';
  return (
    <span className={`badge badge--${resolved} ${className}`}>
      {dot && <span className="badge__dot" aria-hidden="true" />}
      {children ?? label(value)}
    </span>
  );
}

/** Yellow "DEMO …" label for simulated results (AquaCrop, FairTurn, FairCost). */
export function DemoTag({ children = 'Demo data' }) {
  return <span className="demo-tag">{children}</span>;
}
