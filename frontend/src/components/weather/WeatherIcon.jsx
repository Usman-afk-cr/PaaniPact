import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Sun } from 'lucide-react';

/** Maps the weather `icon` key from the API to a Lucide icon and colour tone. */
const ICONS = {
  sunny: { Icon: Sun, tone: 'yellow' },
  'partly-cloudy': { Icon: CloudSun, tone: 'yellow' },
  cloudy: { Icon: Cloud, tone: 'neutral' },
  fog: { Icon: CloudFog, tone: 'neutral' },
  rain: { Icon: CloudRain, tone: 'blue' },
  storm: { Icon: CloudLightning, tone: 'blue' },
};

export function WeatherIcon({ icon, size = 24, boxed = false, className = '' }) {
  const { Icon, tone } = ICONS[icon] || ICONS.cloudy;
  if (!boxed) return <Icon size={size} className={`weather-icon weather-icon--${tone} ${className}`} aria-hidden="true" />;
  return (
    <span className={`weather-icon-box tone--${tone} ${className}`} aria-hidden="true">
      <Icon size={size} />
    </span>
  );
}
