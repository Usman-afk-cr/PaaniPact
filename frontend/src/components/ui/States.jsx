import { CloudOff, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function Skeleton({ height = 16, width = '100%', radius, className = '' }) {
  return <span className={`skeleton ${className}`} style={{ height, width, borderRadius: radius }} aria-hidden="true" />;
}

export function LoadingBlock({ rows = 3, height = 18 }) {
  return (
    <div className="loading-block" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={height} width={`${100 - i * 12}%`} />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <div className="state">
      <span className="state__icon" aria-hidden="true">
        <Icon size={26} />
      </span>
      <h3 className="state__title">{title}</h3>
      {message && <p className="state__message">{message}</p>}
      {action && <div className="state__action">{action}</div>}
    </div>
  );
}

/** Readable message for any thrown error. */
export const errorMessage = (error) => error?.message || 'Something went wrong. Please try again.';

export function ErrorState({ error, onRetry, title = 'Something went wrong' }) {
  return (
    <div className="state state--error" role="alert">
      <span className="state__icon" aria-hidden="true">
        <CloudOff size={26} />
      </span>
      <h3 className="state__title">{title}</h3>
      <p className="state__message">{errorMessage(error)}</p>
      {onRetry && (
        <div className="state__action">
          <Button variant="secondary" icon={RefreshCw} onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

/** loading → skeleton · error → ErrorState · empty → EmptyState · otherwise children */
export function DataState({ loading, error, onRetry, isEmpty, empty, skeleton, children }) {
  if (loading) return skeleton ?? <LoadingBlock />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (isEmpty) return empty ?? <EmptyState />;
  return typeof children === 'function' ? children() : children;
}
