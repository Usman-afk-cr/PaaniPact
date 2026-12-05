import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CalendarDays, Clock, Droplets, Hourglass, MapPin, Sprout, Users } from 'lucide-react';
import { Card, DataState, EmptyState, StatCard, Badge } from '../../components/ui';
import { TubewellCard } from '../../components/domain/TubewellCard';
import { CurrentWeatherCard } from '../../components/weather/CurrentWeatherCard';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { bookingService } from '../../services/bookingService';
import { tubewellService } from '../../services/tubewellService';
import { sharingService } from '../../services/sharingService';
import { weatherService } from '../../services/weatherService';
import { cropProfileService } from '../../services/cropProfileService';
import { formatDate, formatPKR, formatTimeRange, todayIso } from '../../utils/format';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const origin = user.farmLocation;
  const { data, loading, error, reload } = useAsync(
    () =>
      Promise.all([
        bookingService.getMyBookings(),
        tubewellService.getNearbyTubewells({ lat: origin?.lat, lng: origin?.lng, sort: 'distance' }),
        sharingService.listSessions(),
        cropProfileService.getMyCropProfiles(),
        weatherService.getWeather({
          latitude: origin?.lat,
          longitude: origin?.lng,
          location: origin?.label || 'Islamabad',
        }),
      ]).then(([bookings, tubewells, sessions, crops, weather]) => ({ bookings, tubewells, sessions, crops, weather })),
    [user.id],
    { refreshOn: ['bookings', 'tubewells', 'slots', 'sessions', 'cropProfiles'] },
  );

  const today = todayIso();
  const upcoming = data?.bookings.filter((b) => b.status === 'Accepted' && b.date >= today).sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)) ?? [];
  const pending = data?.bookings.filter((b) => b.status === 'Pending') ?? [];
  const mySessions = data?.sessions.filter((s) => s.isParticipant && ['Open', 'Allocated', 'Pending approval'].includes(s.status)) ?? [];
  const completedSessions = data?.sessions.filter((s) => s.isParticipant && s.status === 'Completed') ?? [];
  const openSessions = data?.sessions.filter((s) => s.status === 'Open' && !s.isParticipant) ?? [];
  const nearby = data?.tubewells.filter((t) => t.status === 'Available').slice(0, 3) ?? [];
  const cheapestPrice = nearby.length ? Math.min(...nearby.map((t) => t.pricePerHour)) : null;

  return (
    <div className="page">
      <section className="welcome">
        <div className="welcome__text">
          <p className="welcome__date">
            <CalendarDays size={15} aria-hidden="true" /> {formatDate(today)}
          </p>
          <h1 className="welcome__title">Assalam-o-Alaikum, {user.name.split(' ')[0]}!</h1>
          <p className="welcome__subtitle">Find water, book your turn and share fairly.</p>
        </div>
        <div className="welcome__actions">
          <Link to="/farmer/find" className="btn btn--primary btn--md">
            <MapPin size={16} aria-hidden="true" /> Find tubewells
          </Link>
          <Link to="/farmer/aquacrop" className="btn btn--secondary btn--md">
            <Droplets size={16} aria-hidden="true" /> Check water need
          </Link>
        </div>
      </section>

      <DataState loading={loading} error={error} onRetry={reload}>
        {() => (
          <>
            <div className="grid grid-4">
              <StatCard icon={CalendarCheck} label="Upcoming bookings" value={upcoming.length} hint="Accepted by owners" tone="green" />
              <StatCard icon={Hourglass} label="Pending requests" value={pending.length} hint="Waiting for owner reply" tone="yellow" />
              <StatCard icon={Users} label="Sharing sessions" value={mySessions.length + completedSessions.length} hint={`${completedSessions.length} completed · ${openSessions.length} open to join`} tone="blue" />
              <StatCard icon={Sprout} label="Crop profiles" value={data.crops.length} hint="Used for AquaCrop & FairTurn" tone="green" />
            </div>

            <div className="grid grid-main-side">
              <div className="stack">
                <Card title="Upcoming irrigation turns" icon={CalendarCheck} action={<Link to="/farmer/bookings" className="see-all">All bookings <ArrowRight size={14} /></Link>}>
                  {upcoming.length === 0 && pending.length === 0 ? (
                    <EmptyState title="No bookings yet" message="Find a tubewell near you and request a free time slot." action={<Link to="/farmer/find" className="btn btn--primary btn--sm">Find tubewells</Link>} />
                  ) : (
                    <ul className="list-plain">
                      {[...upcoming, ...pending].slice(0, 5).map((b) => (
                        <li key={b.id}>
                          <span className="list-plain__main">
                            <span className="fw-600">{b.tubewellName}</span>
                            <span className="row text-xs muted">
                              <Clock size={12} aria-hidden="true" /> {formatDate(b.date)}, {formatTimeRange(b.startTime, b.endTime)} Â· {formatPKR(b.estimatedCost)}
                            </span>
                          </span>
                          <Badge value={b.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Nearest available tubewells" icon={MapPin} subtitle={origin ? `From ${origin.label || 'your farm'}` : 'Add your farm location in Settings for distances'} action={<Link to="/farmer/find" className="see-all">Open map <ArrowRight size={14} /></Link>}>
                  {nearby.length === 0 ? (
                    <EmptyState title="No available tubewells" />
                  ) : (
                    <ul className="tubewell-list">
                      {nearby.map((t) => (
                        <li key={t.id}>
                          <TubewellCard tubewell={t} to={`/farmer/tubewells/${t.id}`} cheapest={t.pricePerHour === cheapestPrice} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              <div className="stack">
                <Card title="Weather" action={<Link to="/farmer/weather" className="see-all">Forecast <ArrowRight size={14} /></Link>}>
                  <CurrentWeatherCard weather={data.weather} />
                </Card>
                <Card title="Water sharing" icon={Users} action={<Link to="/farmer/sharing" className="see-all">View <ArrowRight size={14} /></Link>}>
                  {mySessions.length + completedSessions.length + openSessions.length === 0 ? (
                    <p className="text-sm muted">No active sessions. Create one from a tubewell's page.</p>
                  ) : (
                    <ul className="list-plain">
                      {[...mySessions, ...completedSessions, ...openSessions].slice(0, 4).map((s) => (
                        <li key={s.id}>
                          <Link to={`/farmer/sharing/${s.id}`} className="list-plain__main plain-link">
                            <span className="fw-600">{s.title}</span>
                            <span className="text-xs muted" style={{ display: 'block' }}>
                              {formatDate(s.date)} Â· {s.participants.length}/{s.maxParticipants} farmers
                            </span>
                          </Link>
                          <Badge value={s.isParticipant ? s.status : 'Open'}>{s.isParticipant ? undefined : 'Join'}</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}

