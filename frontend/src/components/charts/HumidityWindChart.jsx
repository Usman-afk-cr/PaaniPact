import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatWeekday } from '../../utils/format';

/** Humidity (%) and wind speed (km/h) across the forecast. */
export function HumidityWindChart({ forecast, height = 240 }) {
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const humidity = 'Humidity (%)';
  const wind = 'Wind (km/h)';
  const data = forecast.map((d) => ({ day: formatWeekday(d.date), [humidity]: d.humidity, [wind]: d.windSpeed }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 0, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} />
        <YAxis yAxisId="h" {...axisProps} domain={[0, 100]} width={48} />
        <YAxis yAxisId="w" orientation="right" {...axisProps} width={40} />
        <Tooltip {...tooltipProps} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        <Line yAxisId="h" type="monotone" dataKey={humidity} stroke={colors.series[1]} strokeWidth={2.5} dot={{ r: 3 }} />
        <Line yAxisId="w" type="monotone" dataKey={wind} stroke={colors.series[0]} strokeWidth={2.5} dot={{ r: 3 }} strokeDasharray="5 4" />
      </LineChart>
    </ResponsiveContainer>
  );
}
