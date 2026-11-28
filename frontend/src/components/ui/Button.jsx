import { LoaderCircle } from 'lucide-react';

/**
 * Button with consistent styling.
 * @param {'primary'|'secondary'|'ghost'|'danger'} variant
 * @param {'sm'|'md'} size
 * @param {React.ComponentType} icon  optional Lucide icon shown before the label
 * @param {boolean} loading           shows a spinner and disables the button
 */
export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`btn btn--${variant} btn--${size} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : Icon && <Icon size={16} aria-hidden="true" />}
      {children && <span>{children}</span>}
    </button>
  );
}

/** Square icon-only button. Always pass a `label` for screen readers. */
export function IconButton({ icon: Icon, label, className = '', badge, ...props }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...props}>
      <Icon size={18} aria-hidden="true" />
      {badge ? <span className="icon-btn__badge">{badge}</span> : null}
    </button>
  );
}
