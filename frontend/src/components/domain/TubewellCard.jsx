import { Link } from 'react-router-dom';
import { CalendarClock, Gauge, MapPin, Star, Zap } from 'lucide-react';
import { Badge } from '../ui';
import { formatDistance } from '../../utils/geo';
import { formatPKR, formatShortDate, formatTime } from '../../utils/format';
import './domain.css';

/** Compact tubewell summary used in lists (Find Tubewells, dashboards). */
export function TubewellCard({ tubewell, to, selected = false, onSelect, cheapest = false, actions }) {
  const t = tubewell;
  const body = (
    <>
      <div className="row-between">
        <div className="min-w-0">
          <p className="tubewell-card__name">{t.name}</p>
          <p className="text-xs muted">
            {t.ownerName} · {t.address}
          </p>
        </div>
        <Badge value={t.status} dot />
      </div>
      <div className="tubewell-card__facts">
        <span className="tubewell-card__price">
          {formatPKR(t.pricePerHour)}
          <small>/hour</small>
        </span>
        {cheapest && <Badge variant="green">Lowest price</Badge>}
        {t.distanceKm != null && (
          <span className="row text-sm muted">
            <MapPin size={14} aria-hidden="true" /> {formatDistance(t.distanceKm)}
          </span>
        )}
        <span className="row text-sm muted">
          <Gauge size={14} aria-hidden="true" /> {t.flowRateCusec} cusec
        </span>
        <span className="row text-sm muted">
          <Zap size={14} aria-hidden="true" /> {t.powerSource}
        </span>
        {t.rating ? (
          <span className="row text-sm muted">
            <Star size={14} aria-hidden="true" /> {t.rating}
          </span>
        ) : null}
      </div>
      {t.status === 'Available' && (
        <p className="row text-xs muted">
          <CalendarClock size={13} aria-hidden="true" />
          {t.nextOpenSlot ? `Next free slot: ${formatShortDate(t.nextOpenSlot.date)}, ${formatTime(t.nextOpenSlot.startTime)} · ${t.openSlotCount} free` : 'No free slots published'}
        </p>
      )}
    </>
  );

  return (
    <article className={`tubewell-card ${selected ? 'tubewell-card--selected' : ''}`} onMouseEnter={onSelect ? () => onSelect(t.id) : undefined}>
      {to ? (
        <Link to={to} className="plain-link tubewell-card__link">
          {body}
        </Link>
      ) : (
        <div className="tubewell-card__link">{body}</div>
      )}
      {actions && <div className="tubewell-card__actions">{actions}</div>}
    </article>
  );
}
