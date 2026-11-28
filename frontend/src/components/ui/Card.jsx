/**
 * Rounded surface used for every content block.
 * Pass `title` (and optionally `subtitle`, `icon`, `action`) to render a header row.
 */
export function Card({ title, subtitle, icon: Icon, action, className = '', bodyClassName = '', children, ...props }) {
  const hasHeader = title || action;
  return (
    <section className={`card ${className}`} {...props}>
      {hasHeader && (
        <header className="card__header">
          <div className="card__heading">
            {Icon && (
              <span className="card__icon" aria-hidden="true">
                <Icon size={18} />
              </span>
            )}
            <div>
              {title && <h2 className="card__title">{title}</h2>}
              {subtitle && <p className="card__subtitle">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="card__action">{action}</div>}
        </header>
      )}
      <div className={`card__body ${bodyClassName}`}>{children}</div>
    </section>
  );
}
