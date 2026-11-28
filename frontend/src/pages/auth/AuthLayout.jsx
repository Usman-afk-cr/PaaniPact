import { Link } from 'react-router-dom';
import { CalendarCheck, Droplet, MapPin, Moon, Scale, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { IconButton } from '../../components/ui';
import './auth.css';

const FEATURES = [
  { icon: MapPin, text: 'Find nearby tubewells on a map and compare prices.' },
  { icon: CalendarCheck, text: 'Book irrigation slots – owners accept or reject.' },
  { icon: Scale, text: 'Share water fairly with FairTurn and FairCost.' },
];

/** Split-screen frame for the login and registration pages. */
export function AuthLayout({ children, wide = false }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="auth">
      <aside className="auth__brand">
        <Link to="/" className="auth__logo">
          <span className="brand__logo" aria-hidden="true">
            <Droplet size={22} strokeWidth={2.4} />
          </span>
          <span className="auth__logo-text">PaaniPact</span>
        </Link>
        <div className="auth__pitch">
          <h1 className="auth__headline">Find Water. Book Your Turn. Share Fairly.</h1>
          <p className="auth__subline">PaaniPact connects farmers with nearby agricultural tubewell owners for fair, transparent irrigation.</p>
          <ul className="auth__features">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text}>
                <span aria-hidden="true">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="auth__footnote">Hackathon prototype – Capital Youth Expo, Track 4.</p>
      </aside>

      <main className="auth__main">
        <div className="auth__tools">
          <IconButton icon={isDark ? Sun : Moon} label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} />
        </div>
        <div className={`auth__card ${wide ? 'auth__card--wide' : ''}`}>{children}</div>
      </main>
    </div>
  );
}
