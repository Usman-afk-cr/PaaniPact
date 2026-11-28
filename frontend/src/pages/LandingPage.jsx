import { Link } from 'react-router-dom';
import { Bot, CalendarCheck, Droplet, Droplets, ListOrdered, LogIn, MapPin, Moon, Receipt, Scale, Sprout, Sun, UserPlus } from 'lucide-react';
import { Badge, IconButton } from '../components/ui';
import { ROLE_HOME, useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { env } from '../config/env';

const FEATURES = [
  { icon: MapPin, title: 'Smart map', text: 'See registered tubewells near your farm with live status, distance and flow rate.' },
  { icon: Scale, title: 'Price comparison', text: 'Compare hourly prices side by side and pick the best value for your field.' },
  { icon: CalendarCheck, title: 'Slot booking', text: 'Request free time slots; the owner accepts one farmer per slot – no double booking.' },
  { icon: ListOrdered, title: 'FairTurn', text: 'When farmers share a tubewell, turns are ordered by crop stage and water need.' },
  { icon: Receipt, title: 'FairCost', text: 'Shared bills are split by actual hours used: (your hours ÷ total hours) × total cost.' },
  { icon: Bot, title: 'AI search assistant', text: 'Ask “cheapest tubewell near me” – answers come from stored tubewell records.' },
];

const FARMER_STEPS = ['Enter crop details', 'Check field conditions', 'Assess water need', 'Find & book a tubewell', 'Share fairly and pay your share'];
const OWNER_STEPS = ['Register tubewell', 'Publish free slots', 'Receive requests', 'Confirm one farmer per slot', 'Record usage & costs'];

/** Public home page: what PaaniPact does, with links to log in or register. */
export default function LandingPage() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="landing">
      <header className="landing__nav">
        <Link to="/" className="brand plain-link">
          <span className="brand__logo" aria-hidden="true">
            <Droplet size={20} strokeWidth={2.4} />
          </span>
          <span className="brand__text">
            <span className="brand__name">PaaniPact</span>
          </span>
        </Link>
        <div className="row">
          <IconButton icon={isDark ? Sun : Moon} label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} />
          {user ? (
            <Link to={ROLE_HOME[user.role]} className="btn btn--primary btn--md">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost btn--md">
                <LogIn size={16} aria-hidden="true" /> Log in
              </Link>
              <Link to="/register" className="btn btn--primary btn--md">
                <UserPlus size={16} aria-hidden="true" /> Register
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="landing__hero">
        <div>
          <span className="landing__eyebrow">
            <Droplets size={14} aria-hidden="true" /> Fair irrigation for every farm
          </span>
          <h1 className="landing__title">
            Find Water. <span>Book Your Turn.</span> Share Fairly.
          </h1>
          <p className="landing__lead">
            PaaniPact connects farmers with nearby agricultural tubewell owners. Book irrigation slots, share a tubewell with neighbours and split costs transparently.
          </p>
          <div className="landing__ctas">
            {user ? (
              <Link to={ROLE_HOME[user.role]} className="btn btn--primary btn--md">
                Open my dashboard
              </Link>
            ) : (
              <>
                <Link to="/register?role=farmer" className="btn btn--primary btn--md">
                  <Sprout size={16} aria-hidden="true" /> I'm a farmer
                </Link>
                <Link to="/register?role=owner" className="btn btn--secondary btn--md">
                  <Droplets size={16} aria-hidden="true" /> I own a tubewell
                </Link>
                <Link to="/login" className="btn btn--ghost btn--md">
                  Try the demo accounts
                </Link>
              </>
            )}
          </div>
          {env.useMockData && <p className="text-xs muted" style={{ marginTop: 12 }}>Prototype running in demo mode – all data is sample data stored in your browser.</p>}
        </div>

        <div className="landing__visual" aria-hidden="true">
          <div className="stack">
            <div className="row-between">
              <strong>Ali Tubewell – Chak 207</strong>
              <Badge value="Available" dot />
            </div>
            <div className="row wrap text-sm muted">
              <span>Rs 1,200/hour</span>·<span>1.5 cusec</span>·<span>2.3 km away</span>
            </div>
            <div className="slot-grid">
              {[
                ['6:00 – 8:00 AM', 'requested'],
                ['8:00 – 10:00 AM', 'open'],
                ['10:00 – 12:00 PM', 'booked'],
                ['2:00 – 4:00 PM', 'shared'],
              ].map(([time, state]) => (
                <div key={time} className={`slot slot--${state}`}>
                  <span className="slot__time">{time}</span>
                  <Badge value={state} />
                </div>
              ))}
            </div>
            <div className="turn-bar">
              <span className="turn-bar__seg" style={{ flexGrow: 1.5, background: 'var(--chart-1)' }}>1</span>
              <span className="turn-bar__seg" style={{ flexGrow: 2, background: 'var(--chart-2)' }}>2</span>
              <span className="turn-bar__seg" style={{ flexGrow: 2.5, background: 'var(--chart-3)' }}>3</span>
            </div>
            <p className="text-xs muted">FairTurn shares one tubewell window between three farmers.</p>
          </div>
        </div>
      </section>

      <section className="landing__section">
        <h2 className="landing__section-title">Everything for fair water access</h2>
        <p className="landing__section-lead">Built for farmers who don't own a tubewell, and for owners who want to rent spare capacity transparently.</p>
        <div className="grid grid-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="feature-card">
              <span className="feature-card__icon" aria-hidden="true">
                <Icon size={22} />
              </span>
              <h3>{title}</h3>
              <p className="text-sm muted">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing__section">
        <h2 className="landing__section-title">How it works</h2>
        <p className="landing__section-lead">Two journeys, one shared record.</p>
        <div className="stack">
          <p className="details-subtitle">Farmer</p>
          <ol className="journey">
            {FARMER_STEPS.map((s) => (
              <li key={s} className="text-sm fw-600">
                {s}
              </li>
            ))}
          </ol>
          <p className="details-subtitle">Tubewell owner</p>
          <ol className="journey">
            {OWNER_STEPS.map((s) => (
              <li key={s} className="text-sm fw-600">
                {s}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="landing__footer">PaaniPact · Capital Youth Expo hackathon prototype (Track 4) · Map data © OpenStreetMap contributors</footer>
    </div>
  );
}
