import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatNumber, formatWeekday } from '../../utils/format';

/** Daily water used vs. daily target, in litres. */
export function WaterUsageChart({ data, height = 260 }) {
  const { t } = useTranslation();
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const used = t('charts.used');
  const target = t('charts.target');
  const chartData = data.map((d) => ({ day: formatWeekday(d.date), [used]: d.liters, [target]: d.target }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} />
        <YAxis {...axisProps} width={52} tickFormatter={(v) => `${v / 1000}k`} />
        <Tooltip {...tooltipProps} formatter={(value) => t('format.liters', { value: formatNumber(value) })} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        <Bar dataKey={used} fill={colors.series[1]} radius={[6, 6, 0, 0]} maxBarSize={36} />
        <Line type="step" dataKey={target} stroke={colors.series[2]} strokeWidth={2} strokeDasharray="6 4" dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
