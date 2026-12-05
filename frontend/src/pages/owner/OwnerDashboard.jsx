import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock, Droplets, Gauge, Inbox, Plus, Users, Wallet } from 'lucide-react';
import { Badge, Card, DataState, EmptyState, StatCard } from '../../components/ui';
import { TubewellMap } from '../../components/map/TubewellMap';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { tubewellService } from '../../services/tubewellService';
import { bookingService } from '../../services/bookingService';
import { sharingService } from '../../services/sharingService';
import { usageService } from '../../services/usageService';
import { formatDate, formatHours, formatPKR, formatTimeRange, todayIso } from '../../utils/format';

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(
    () =>
      Promise.all([tubewellService.getMyTubewells(), bookingService.getOwnerBookings(), sharingService.listSessions(), usageService.getUsage()]).then(([tubewells, bookings, sessions, usage]) => ({ tubewells, bookings, sessions, usage })),
    [user.id],
    { refreshOn: ['tubewells', 'bookings', 'sessions', 'usage', 'slots'] },
  );

  const today = todayIso();
  const pending = data?.bookings.filter((b) => b.status === 'Pending') ?? [];
  const upcoming = data?.bookings.filter((b) => b.status === 'Accepted' && b.date >= today).sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)) ?? [];
  const sessionsToApprove = data?.sessions.filter((s) => s.status === 'Pending approval') ?? [];
  const monthStart = today.slice(0, 8) + '01';
  const monthUsage = data?.usage.filter((u) => u.date >= monthStart) ?? [];
  const monthHours = monthUsage.reduce((s, u) => s + u.hours, 0);
  const monthIncome = data ? data.bookings.filter((b) => b.status === 'Completed' && b.date >= monthStart).reduce((s, b) => s + (b.hoursUsed ?? b.hours) * b.pricePerHour, 0) : 0;

  return (
    <div className="page">
      <section className="welcome welcome--owner">
        <div className="welcome__text">
          <p className="welcome__date">
            <CalendarDays size={15} aria-hidden="true" /> {formatDate(today)}
          </p>
          <h1 className="welcome__title">Welcome, {user.name.split(' ')[0]}!</h1>
          <p className="welcome__subtitle">Manage your tubewells, slots and booking requests.</p>
        </div>
        <div className="welcome__actions">
          <Link to="/owner/bookings" className="btn btn--primary btn--md">
            <Inbox size={16} aria-hidden="true" /> Booking requests {pending.length ? `(${pending.length})` : ''}
          </Link>
          <Link to="/owner/tubewells/new" className="btn btn--secondary btn--md">
            <Plus size={16} aria-hidden="true" /> Register tubewell
          </Link>
        </div>
      </section>

      <DataState loading={loading} error={error} onRetry={reload}>
        {() => (
          <>
            <div className="grid grid-4">
              <StatCard icon={Droplets} label="My tubewells" value={data.tubewells.length} hint={`${data.tubewells.filter((t) => t.status === 'Available').length} available`} tone="blue" />
              <StatCard icon={Inbox} label="Pending requests" value={pending.length} hint={`${sessionsToApprove.length} sharing session(s) to approve`} tone="yellow" />
              <StatCard icon={Gauge} label="Hours pumped this month" value={formatHours(monthHours)} hint={`${monthUsage.length} usage records`} tone="green" />
              <StatCard icon={Wallet} label="Completed bookings (month)" value={formatPKR(monthIncome)} hint="Based on recorded hours" tone="green" />
            </div>

            <div className="grid grid-main-side">
              <div className="stack">
                <Card title="Requests needing your reply" icon={Inbox} action={<Link to="/owner/bookings" className="see-all">Open <ArrowRight size={14} /></Link>}>
                  {pending.length + sessionsToApprove.length === 0 ? (
                    <EmptyState title="All caught up" message="New booking requests from farmers will appear here." />
                  ) : (
                    <ul className="list-plain">
                      {pending.slice(0, 5).map((b) => (
                        <li key={b.id}>
                          <span className="list-plain__main">
                            <span className="fw-600">{b.farmerName}</span>
                            <span className="row text-xs muted">
                              <Clock size={12} aria-hidden="true" /> {b.tubewellName} · {formatDate(b.date)}, {formatTimeRange(b.startTime, b.endTime)}
                            </span>
                          </span>
                          {b.conflicts > 0 && <Badge variant="yellow">{b.conflicts + 1} want this slot</Badge>}
                          <Badge value="Pending" />
                        </li>
                      ))}
                      {sessionsToApprove.map((s) => (
                        <li key={s.id}>
                          <Link to={`/owner/sharing/${s.id}`} className="list-plain__main plain-link">
                            <span className="fw-600">Sharing: {s.title}</span>
                            <span className="text-xs muted" style={{ display: 'block' }}>
                              {s.createdBy.name} · {formatDate(s.date)}, {formatTimeRange(s.startTime, s.endTime)}
                            </span>
                          </Link>
                          <Badge value={s.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Upcoming confirmed turns" icon={CalendarDays}>
                  {upcoming.length === 0 ? (
                    <p className="text-sm muted">No confirmed bookings coming up.</p>
                  ) : (
                    <ul className="list-plain">
                      {upcoming.slice(0, 6).map((b) => (
                        <li key={b.id}>
                          <span className="list-plain__main">
                            <span className="fw-600">{b.farmerName}</span>
                            <span className="text-xs muted" style={{ display: 'block' }}>
                              {b.tubewellName} · {formatDate(b.date)}, {formatTimeRange(b.startTime, b.endTime)}
                            </span>
                          </span>
                          <span className="text-sm fw-600">{formatPKR(b.estimatedCost)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              <div className="stack">
                <Card title="My tubewells" icon={Droplets} action={<Link to="/owner/tubewells" className="see-all">Manage <ArrowRight size={14} /></Link>}>
                  {data.tubewells.length === 0 ? (
                    <EmptyState title="No tubewells yet" action={<Link to="/owner/tubewells/new" className="btn btn--primary btn--sm">Register one</Link>} />
                  ) : (
                    <div className="stack">
                      <TubewellMap tubewells={data.tubewells} height={220} />
                      <ul className="list-plain">
                        {data.tubewells.map((t) => (
                          <li key={t.id}>
                            <span className="list-plain__main">
                              <span className="fw-600">{t.name}</span>
                              <span className="text-xs muted" style={{ display: 'block' }}>
                                {formatPKR(t.pricePerHour)}/h · {t.openSlotCount} free slots
                              </span>
                            </span>
                            <Badge value={t.status} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
                <Card title="Water sharing" icon={Users} action={<Link to="/owner/sharing" className="see-all">View <ArrowRight size={14} /></Link>}>
                  <p className="text-sm muted">
                    {data.sessions.filter((s) => ['Open', 'Allocated'].includes(s.status)).length} active session(s) · {data.sessions.filter((s) => s.status === 'Completed').length} completed · {sessionsToApprove.length} awaiting approval
                  </p>
                </Card>
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
