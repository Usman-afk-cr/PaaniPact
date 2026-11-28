import { Droplets, MapPin, Umbrella, Wind } from 'lucide-react';
import { WeatherIcon } from './WeatherIcon';
import { formatRelativeTime } from '../../utils/format';

/** Compact current-weather summary used on the dashboard. */
export function CurrentWeatherCard({ weather }) {
  const { current, updatedAt, location } = weather;
  const metrics = [
    { icon: Droplets, label: 'Humidity', value: `${current.humidity}%` },
    { icon: Umbrella, label: 'Rain chance', value: `${current.rainProbability}%` },
    { icon: Wind, label: 'Wind', value: `${current.windSpeed} km/h ${current.windDirection}` },
  ];

  return (
    <div className="current-weather">
      <div className="current-weather__top">
        <div>
          <p className="current-weather__location">
            <MapPin size={14} aria-hidden="true" /> {location}
          </p>
          <p className="current-weather__temp">
            {current.temperature}
            <span>°C</span>
          </p>
          <p className="current-weather__condition">{current.condition}</p>
          <p className="text-xs muted">{`Feels like ${current.feelsLike}°C · updated ${formatRelativeTime(updatedAt)}`}</p>
        </div>
        <WeatherIcon icon={current.icon} size={56} className="current-weather__icon" />
      </div>
      <div className="current-weather__metrics">
        {metrics.map(({ icon: Icon, label, value }) => (
          <div key={label} className="metric">
            <Icon size={16} className="metric__icon" aria-hidden="true" />
            <span className="metric__label">{label}</span>
            <span className="metric__value">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
