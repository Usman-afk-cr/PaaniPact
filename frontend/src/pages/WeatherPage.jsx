import { useMemo, useState } from 'react';
import { CloudRain, Droplets, Eye, Gauge, Info, Lightbulb, MapPin, RefreshCw, Sun, Sunrise, Thermometer, TriangleExclamationPoint, Umbrella, Wind } from 'lucide-react';
import { Button, Card, DataState, LoadingBlock, MockDataNotice, PageHeader, Skeleton } from '../components/ui';
import { WeatherIcon } from '../components/weather/WeatherIcon';
import { TemperatureChart } from '../components/charts/TemperatureChart';
import { RainfallChart } from '../components/charts/RainfallChart';
import { HumidityWindChart } from '../components/charts/HumidityWindChart';
import { weatherService } from '../services/weatherService';
import { useAsync } from '../hooks/useAsync';
import { formatRelativeTime, formatShortDate, formatWeekday } from '../utils/format';
import './WeatherPage.css';

/** Simple rule-based irrigation/farming tips derived from a day's forecast. */
function adviceFor(day) {
  const tips = [];
  if (day.rainProbability >= 60) tips.push('Rain is likely â€“ you may be able to postpone irrigation. Avoid spraying or fertilising.');
  if (day.rainProbability >= 30 && day.rainProbability < 60) tips.push('Showers are possible â€“ keep an eye on the sky before booking a long irrigation turn.');
  if (day.windSpeed >= 15) tips.push('Windy â€“ sprinkler irrigation and spraying are less effective today.');
  if (day.humidity >= 80) tips.push('High humidity â€“ watch for fungal disease.');
  if (day.icon === 'fog') tips.push('Morning fog â€“ plan field work for later in the day.');
  if (day.low <= 5) tips.push('Frost risk â€“ a light irrigation the evening before can protect crops.');
  if (!tips.length) tips.push('Good conditions for irrigation and field work.');
  return tips;
}

export default function WeatherPage() {
  const { data, loading, error, reload } = useAsync(() => weatherService.getWeather(), []);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedDay = data?.forecast[selectedIndex];
  const tips = useMemo(() => (selectedDay ? adviceFor(selectedDay) : []), [selectedDay]);

  const header = (
    <PageHeader
      title="Weather"
      description="Current conditions and a 7-day forecast to plan irrigation."
      actions={
        <Button variant="secondary" icon={RefreshCw} onClick={reload} loading={loading}>
          Refresh
        </Button>
      }
    />
  );

  if (loading && !data) {
    return (
      <div className="page">
        {header}
        <div className="grid grid-main-side">
          <Skeleton height={300} radius={14} />
          <Skeleton height={300} radius={14} />
        </div>
        <LoadingBlock rows={4} />
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="page">
        {header}
        <Card>
          <DataState error={error} onRetry={reload} />
        </Card>
      </div>
    );
  }

  const { current, forecast, alerts, location, updatedAt } = data;
  const details = [
    { icon: Thermometer, label: 'Feels like', value: `${current.feelsLike}Â°C` },
    { icon: Droplets, label: 'Humidity', value: `${current.humidity}%` },
    { icon: Umbrella, label: 'Rain chance', value: `${current.rainProbability}%` },
    { icon: Wind, label: 'Wind', value: `${current.windSpeed} km/h ${current.windDirection}` },
    { icon: Sun, label: 'UV index', value: current.uvIndex },
    { icon: Gauge, label: 'Pressure', value: `${current.pressure} hPa` },
    { icon: Eye, label: 'Visibility', value: `${current.visibilityKm} km` },
    { icon: Sunrise, label: 'Sunrise / sunset', value: `${current.sunrise} / ${current.sunset}` },
  ];

  return (
    <div className="page">
      {header}
      <section className="grid grid-main-side">
        <div className="weather-hero">
          <div className="weather-hero__main">
            <div>
              <p className="weather-hero__location">
                <MapPin size={15} aria-hidden="true" /> {location} <MockDataNotice>Sample weather</MockDataNotice>
              </p>
              <p className="weather-hero__temp">{current.temperature}Â°</p>
              <p className="weather-hero__condition">{current.condition}</p>
              <p className="weather-hero__range">
                High {forecast[0].high}Â° Â· Low {forecast[0].low}Â° Â· updated {formatRelativeTime(updatedAt)}
              </p>
            </div>
            <WeatherIcon icon={current.icon} size={96} className="weather-hero__icon" />
          </div>
          <div className="weather-hero__details">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="weather-detail">
                <Icon size={18} aria-hidden="true" />
                <div>
                  <p className="weather-detail__label">{label}</p>
                  <p className="weather-detail__value">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Card title="Alerts" icon={TriangleExclamationPoint}>
          {alerts.length === 0 ? (
            <p className="muted text-sm">No weather alerts.</p>
          ) : (
            <ul className="alert-list">
              {alerts.map((alert) => (
                <li key={alert.id} className={`alert alert--${alert.severity}`}>
                  {alert.severity === 'warning' ? <TriangleExclamationPoint size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
                  <div>
                    <p className="alert__title">{alert.title}</p>
                    <p className="alert__message">{alert.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <Card title="7-day forecast" subtitle="Select a day for details and advice." icon={CloudRain}>
        <div className="forecast" role="tablist" aria-label="7-day forecast">
          {forecast.map((day, index) => (
            <button key={day.date} type="button" role="tab" aria-selected={index === selectedIndex} className={`forecast-day ${index === selectedIndex ? 'forecast-day--active' : ''}`} onClick={() => setSelectedIndex(index)}>
              <span className="forecast-day__name">{index === 0 ? 'Today' : formatWeekday(day.date)}</span>
              <WeatherIcon icon={day.icon} size={30} />
              <span className="forecast-day__temps">
                <strong>{day.high}Â°</strong> <span className="muted">{day.low}Â°</span>
              </span>
              <span className="forecast-day__rain">
                <Umbrella size={12} aria-hidden="true" /> {day.rainProbability}%
              </span>
            </button>
          ))}
        </div>

        {selectedDay && (
          <div className="forecast-detail">
            <div className="forecast-detail__summary">
              <WeatherIcon icon={selectedDay.icon} size={28} boxed />
              <div>
                <p className="fw-600">{formatShortDate(selectedDay.date)}</p>
                <p className="text-sm muted">{selectedDay.condition}</p>
              </div>
            </div>
            <dl className="forecast-detail__stats">
              <div>
                <dt>Temperature</dt>
                <dd>
                  {selectedDay.low}Â° â€“ {selectedDay.high}Â°C
                </dd>
              </div>
              <div>
                <dt>Rainfall</dt>
                <dd>{selectedDay.rainfallMm} mm</dd>
              </div>
              <div>
                <dt>Humidity</dt>
                <dd>{selectedDay.humidity}%</dd>
              </div>
              <div>
                <dt>Wind</dt>
                <dd>{selectedDay.windSpeed} km/h</dd>
              </div>
            </dl>
            <div className="forecast-detail__advice">
              <p className="row text-sm fw-600" style={{ gap: 6 }}>
                <Lightbulb size={16} aria-hidden="true" /> Irrigation advice
              </p>
              <ul>
                {tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Card>

      <section className="grid grid-2">
        <Card title="Temperature" subtitle="Daily high and low (Â°C)" icon={Thermometer}>
          <TemperatureChart forecast={forecast} />
        </Card>
        <Card title="Rainfall" subtitle="Expected rain (mm) and chance (%)" icon={CloudRain}>
          <RainfallChart forecast={forecast} />
        </Card>
      </section>

      <Card title="Humidity and wind" icon={Wind}>
        <HumidityWindChart forecast={forecast} />
      </Card>
      <p className="text-xs muted">Live weather forecast powered by Open-Meteo.</p>
    </div>
  );
}

