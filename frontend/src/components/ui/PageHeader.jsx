import { FlaskConical } from 'lucide-react';
import { env } from '../../config/env';

/** Page title, description and optional actions. */
export function PageHeader({ title, description, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-header__title">{title}</h1>
        {description && <p className="page-header__description">{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}

/** Chip shown in mock mode so sample data is never mistaken for real data. */
export function MockDataNotice({ children = 'Sample data' }) {
  if (!env.useMockData) return null;
  return (
    <span className="mock-notice" title="Sample data for the frontend demo – not real.">
      <FlaskConical size={13} aria-hidden="true" />
      {children}
    </span>
  );
}
