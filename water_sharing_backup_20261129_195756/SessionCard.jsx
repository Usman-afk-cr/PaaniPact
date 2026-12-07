import { Link } from 'react-router-dom';
import { CalendarDays, Clock, Droplets, Users } from 'lucide-react';
import { Badge, ProgressBar } from '../ui';
import { formatDate, formatHours, formatTimeRange } from '../../utils/format';
import './domain.css';

/** Sharing-session summary card linking to the session page. */
export function SessionCard({ session: s, to }) {
  const requestedPct = Math.min(100, ((s.requestedHoursTotal ?? 0) / s.totalHours) * 100);
  return (
    <Link to={to} className="plain-link session-card">
      <div className="row-between">
        <div className="min-w-0">
          <p className="text-xs muted">{s.id}</p>
          <p className="booking-card__title">{s.title}</p>
        </div>
        <Badge value={s.status} dot />
      </div>
      <div className="booking-card__facts">
        <span className="row text-sm">
          <Droplets size={14} aria-hidden="true" /> {s.tubewellName}
        </span>
        <span className="row text-sm">
          <CalendarDays size={14} aria-hidden="true" /> {formatDate(s.date)}
        </span>
        <span className="row text-sm">
          <Clock size={14} aria-hidden="true" /> {formatTimeRange(s.startTime, s.endTime)} · {formatHours(s.totalHours)}
        </span>
        <span className="row text-sm">
          <Users size={14} aria-hidden="true" /> {s.participants.length}/{s.maxParticipants} farmers
        </span>
      </div>
      <ProgressBar value={requestedPct} tone={requestedPct > 100 ? 'red' : 'blue'} size="sm" label={`${formatHours(s.requestedHoursTotal ?? 0)} requested of ${formatHours(s.totalHours)}`} />
      <div className="row wrap">
        {s.isCreator && <Badge variant="green">Created by you</Badge>}
        {s.isParticipant && !s.isCreator && <Badge variant="blue">Joined</Badge>}
        {s.isFull && s.status === 'Open' && <Badge variant="neutral">Full</Badge>}
      </div>
    </Link>
  );
}
