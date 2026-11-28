/**
 * Summary card with an icon, a big value and a short hint – used on dashboards.
 * @param {'green'|'yellow'|'blue'|'red'|'neutral'} tone  colour of the icon tile
 */
export function StatCard({ icon: Icon, label, value, hint, tone = 'green', children }) {
  return (
    <div className="stat-card">
      <div className={`stat-card__icon tone--${tone}`} aria-hidden="true">
        <Icon size={22} />
      </div>
      <div className="stat-card__content">
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value">{value}</p>
        {hint && <p className="stat-card__hint">{hint}</p>}
        {children}
      </div>
    </div>
  );
}
