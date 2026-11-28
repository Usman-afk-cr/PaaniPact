import { useState } from 'react';
import { CalendarDays, ChevronDown, Clock, MapPin, Phone, Sprout, TriangleExclamationPoint } from 'lucide-react';
import { Badge } from '../ui';
import { formatDate, formatDateTime, formatHours, formatPKR, formatTimeRange } from '../../utils/format';
import { formatDistance } from '../../utils/geo';
import './domain.css';

/**
 * One booking with its status timeline. `perspective` decides whose details are shown
 * (owner sees the farmer, farmer sees the tubewell). Action buttons are passed in.
 */
export function BookingCard({ booking: b, perspective = 'farmer', actions }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`booking-card booking-card--${b.status.toLowerCase()}`}>
      <div className="row-between wrap">
        <div className="min-w-0">
          <p className="text-xs muted">{b.id}</p>
          <p className="booking-card__title">{perspective === 'owner' ? b.farmerName : b.tubewellName}</p>
          <p className="text-xs muted">{perspective === 'owner' ? b.tubewellName : `Owner: ${b.ownerName}`}</p>
        </div>
        <Badge value={b.status} dot />
      </div>

      <div className="booking-card__facts">
        <span className="row text-sm">
          <CalendarDays size={14} aria-hidden="true" /> {formatDate(b.date)}
        </span>
        <span className="row text-sm">
          <Clock size={14} aria-hidden="true" /> {formatTimeRange(b.startTime, b.endTime)} ({formatHours(b.hours)})
        </span>
        <span className="row text-sm fw-600">{formatPKR(b.estimatedCost)} est.</span>
        {b.cropLabel && (
          <span className="row text-sm muted">
            <Sprout size={14} aria-hidden="true" /> {b.cropLabel}
            {b.areaAcres ? ` · ${b.areaAcres} acres` : ''}
          </span>
        )}
        {perspective === 'owner' && (
          <>
            <span className="row text-sm muted">
              <Phone size={14} aria-hidden="true" /> {b.farmerPhone}
            </span>
            {b.distanceKm != null && (
              <span className="row text-sm muted">
                <MapPin size={14} aria-hidden="true" /> {formatDistance(b.distanceKm)} from farm
              </span>
            )}
          </>
        )}
      </div>

      {b.message && <p className="booking-card__message">“{b.message}”</p>}
      {b.ownerNote && (
        <p className="text-sm muted">
          <strong>Owner note:</strong> {b.ownerNote}
        </p>
      )}
      {b.conflicts > 0 && (
        <p className="form-hint-warning row">
          <TriangleExclamationPoint size={14} aria-hidden="true" /> {b.conflicts} other farmer{b.conflicts > 1 ? 's' : ''} requested this slot. Accepting this one rejects the others automatically.
        </p>
      )}

      <div className="row-between wrap">
        <button type="button" className="link-btn row" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <ChevronDown size={14} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined }} /> Status history
        </button>
        {actions && <div className="row wrap">{actions}</div>}
      </div>
      {open && (
        <ol className="timeline">
          {b.history.map((h, i) => (
            <li key={i}>
              <Badge value={h.status} />
              <span className="text-xs muted">
                {formatDateTime(h.at)} · {h.by?.name}
              </span>
              {h.note && <span className="text-xs">{h.note}</span>}
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
