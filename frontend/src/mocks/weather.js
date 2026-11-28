import { daysFromToday, hoursAgo } from './seedUtils';

/** MOCK DATA – winter weather pattern for Faisalabad. Not a real forecast. */
const pattern = [
  { condition: 'Partly cloudy', icon: 'partly-cloudy', high: 24, low: 11, rainProbability: 10, rainfallMm: 0, humidity: 66, windSpeed: 9 },
  { condition: 'Foggy morning', icon: 'fog', high: 22, low: 10, rainProbability: 5, rainfallMm: 0, humidity: 82, windSpeed: 5 },
  { condition: 'Sunny', icon: 'sunny', high: 25, low: 11, rainProbability: 0, rainfallMm: 0, humidity: 58, windSpeed: 8 },
  { condition: 'Cloudy', icon: 'cloudy', high: 21, low: 12, rainProbability: 35, rainfallMm: 1.2, humidity: 71, windSpeed: 12 },
  { condition: 'Light rain', icon: 'rain', high: 19, low: 11, rainProbability: 70, rainfallMm: 6.5, humidity: 84, windSpeed: 15 },
  { condition: 'Partly cloudy', icon: 'partly-cloudy', high: 21, low: 9, rainProbability: 15, rainfallMm: 0, humidity: 69, windSpeed: 10 },
  { condition: 'Sunny', icon: 'sunny', high: 23, low: 8, rainProbability: 0, rainfallMm: 0, humidity: 55, windSpeed: 7 },
];

export const weatherSeed = {
  location: 'Faisalabad, Punjab',
  updatedAt: hoursAgo(0.5),
  /** Rainfall over the past 7 days – used to pre-fill AquaCrop inputs. */
  rainfallLast7DaysMm: 3.5,
  current: {
    temperature: 22,
    feelsLike: 21,
    condition: 'Partly cloudy',
    icon: 'partly-cloudy',
    humidity: 66,
    rainProbability: 10,
    windSpeed: 9,
    windDirection: 'NW',
    uvIndex: 4,
    pressure: 1016,
    visibilityKm: 4,
    sunrise: '06:41',
    sunset: '17:09',
  },
  forecast: pattern.map((day, index) => ({ date: daysFromToday(index), ...day })),
  alerts: [
    { id: 'alert-1', severity: 'warning', title: 'Dense fog expected tomorrow morning', message: 'Visibility may drop below 200 m until 10 AM. Avoid spraying early.' },
    { id: 'alert-2', severity: 'info', title: 'Light rain likely in 4 days', message: 'Around 6 mm expected. You may be able to delay one irrigation.' },
  ],
};
