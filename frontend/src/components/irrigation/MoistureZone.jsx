import { useTranslation } from 'react-i18next';
import { CalendarPlus } from 'lucide-react';
import { Badge } from '../ui';
import { formatDate, tv } from '../../utils/format';

/** Status of a field's soil moisture relative to its target range. */
export function moistureStatus(zone) {
  if (zone.moisture < zone.targetMin) return { value: 'Too dry', variant: 'red', tone: 'red' };
  if (zone.moisture > zone.targetMax) return { value: 'Too wet', variant: 'blue', tone: 'blue' };
  return { value: 'Optimal', variant: 'green', tone: 'green' };
}

const SCALE_MAX = 60;
const pct = (v) => `${Math.min((v / SCALE_MAX) * 100, 100)}%`;

/** One row: field name, moisture bar with target band, status and a quick "schedule" button. */
export function MoistureZone({ zone, onSchedule }) {
  const { t } = useTranslation();
  const status = moistureStatus(zone);
  return (
    <li className="zone">
      <div className="zone__head">
        <div className="min-w-0">
          <p className="zone__field">{zone.field}</p>
          <p className="zone__meta">{t('irrigation.zoneMeta', { crop: tv(zone.crop), method: tv(zone.method), date: formatDate(zone.lastIrrigated) })}</p>
        </div>
        <Badge variant={status.variant} dot>
          {tv(status.value)}
        </Badge>
      </div>
      <div className="zone__bar-row">
        <div className="zone__track" role="img" aria-label={t('irrigation.moistureAria', { value: zone.moisture, min: zone.targetMin, max: zone.targetMax })}>
          <span className="zone__target" style={{ left: pct(zone.targetMin), width: `calc(${pct(zone.targetMax)} - ${pct(zone.targetMin)})` }} />
          <span className={`zone__fill tone-bg--${status.tone}`} style={{ width: pct(zone.moisture) }} />
        </div>
        <span className="zone__value ltr">{zone.moisture}%</span>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSchedule(zone)}
          aria-label={t('irrigation.scheduleFor', { field: zone.field })}
          title={t('irrigation.scheduleFor', { field: zone.field })}
        >
          <CalendarPlus size={17} />
        </button>
      </div>
    </li>
  );
}
