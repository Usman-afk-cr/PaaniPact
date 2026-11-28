import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatWeekday } from '../../utils/format';

/** Expected rainfall (bars, mm) and rain probability (line, %). */
export function RainfallChart({ forecast, height = 260 }) {
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const rain = 'Rainfall (mm)';
  const chance = 'Rain chance (%)';
  const data = forecast.map((d) => ({ day: formatWeekday(d.date), [rain]: d.rainfallMm, [chance]: d.rainProbability }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 10, right: 0, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} />
        <YAxis yAxisId="mm" {...axisProps} width={48} />
        <YAxis yAxisId="pct" orientation="right" {...axisProps} unit="%" domain={[0, 100]} width={44} />
        <Tooltip {...tooltipProps} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        <Bar yAxisId="mm" dataKey={rain} fill={colors.series[1]} radius={[6, 6, 0, 0]} maxBarSize={32} />
        <Line yAxisId="pct" type="monotone" dataKey={chance} stroke={colors.series[2]} strokeWidth={2.5} dot={{ r: 3 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
