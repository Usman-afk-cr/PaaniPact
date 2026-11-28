import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatWeekday } from '../../utils/format';

/** Daily high/low temperature for the forecast period. */
export function TemperatureChart({ forecast, height = 260 }) {
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const high = 'High';
  const low = 'Low';
  const data = forecast.map((d) => ({ day: formatWeekday(d.date), [high]: d.high, [low]: d.low }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="tempHigh" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.series[2]} stopOpacity={0.35} />
            <stop offset="100%" stopColor={colors.series[2]} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="tempLow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.series[1]} stopOpacity={0.3} />
            <stop offset="100%" stopColor={colors.series[1]} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} />
        <YAxis {...axisProps} unit="°" width={48} />
        <Tooltip {...tooltipProps} formatter={(value) => `${value}°C`} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        <Area type="monotone" dataKey={high} stroke={colors.series[4]} strokeWidth={2.5} fill="url(#tempHigh)" dot={{ r: 3 }} activeDot={{ r: 5 }} />
        <Area type="monotone" dataKey={low} stroke={colors.series[1]} strokeWidth={2.5} fill="url(#tempLow)" dot={{ r: 3 }} activeDot={{ r: 5 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
