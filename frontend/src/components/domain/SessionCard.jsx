import { Link } from 'react-router-dom';
import { CalendarDays, Clock, Droplets, Users } from 'lucide-react';
import { Badge, ProgressBar } from '../ui';
import { formatDate, formatDateTime, formatHours, formatPKR, formatTimeRange } from '../../utils/format';
import './domain.css';

/** Sharing-session summary card linking to the session page. */
export function SessionCard({ session: s, to }) {
  const requestedPct = s.totalHours > 0 ? Math.min(100, ((s.requestedHoursTotal ?? 0) / s.totalHours) * 100) : 0;
  const participantCount = s.participantCount ?? s.participants?.length ?? 0;
  const participation = s.myParticipation;
  const participationStatus = s.status === 'Completed'
    ? 'Completed'
    : ['Cancelled', 'Declined'].includes(s.status)
      ? s.status
    : participation?.actualMinutes > 0 || participation?.actualWaterM3 != null
      ? 'Usage Recorded'
      : participation?.status === 'Allocated'
        ? 'Allocated'
        : 'Joined / Awaiting Allocation';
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
          <Users size={14} aria-hidden="true" /> {participantCount}/{s.maxParticipants} farmers
        </span>
      </div>
      <ProgressBar value={requestedPct} tone={requestedPct > 100 ? 'red' : 'blue'} size="sm" label={`${formatHours(s.requestedHoursTotal ?? 0)} requested of ${formatHours(s.totalHours)}`} />
      {participation && (
        <div className="stack" style={{ gap: 6 }}>
          <div className="row-between wrap">
            <Badge value={participationStatus} />
            <span className="text-xs muted">
              Joined {participation.joinedAt ? formatDateTime(participation.joinedAt) : 'time not recorded'}
            </span>
          </div>
          <span className="text-xs muted">
            Requested {formatHours(participation.requestedHours)} · Crop profile not retained by the current backend
          </span>
          {participation.turnOrder != null && (
            <span className="text-xs muted">
              Turn #{participation.turnOrder} · Priority {participation.priorityScore ?? '—'} · Allocated {formatHours(participation.allocatedHours)}
            </span>
          )}
          {participation.scheduledStartTime && participation.scheduledEndTime && (
            <span className="text-xs muted">
              Scheduled {formatTimeRange(participation.scheduledStartTime, participation.scheduledEndTime)}
            </span>
          )}
          {participation.actualMinutes != null && (
            <span className="text-xs muted">
              Actual usage {formatHours(participation.actualMinutes / 60)}
              {participation.actualWaterM3 != null ? ` · ${participation.actualWaterM3} m³` : ''}
            </span>
          )}
          {s.status === 'Completed' && (
            <span className="text-xs muted">
              FairCost payable {formatPKR(participation.totalCostShare)}
            </span>
          )}
        </div>
      )}
      <div className="row wrap">
        {s.isCreator && <Badge variant="green">Created by you</Badge>}
        {s.isParticipant && !s.isCreator && <Badge variant="blue">Joined</Badge>}
        {s.isFull && s.status === 'Open' && <Badge variant="neutral">Full</Badge>}
      </div>
    </Link>
  );
}
