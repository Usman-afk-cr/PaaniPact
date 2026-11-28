import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatShortDate } from '../../utils/format';

/** Hours of water used per day, split by confirmed vs self-reported. */
export function UsageChart({ records, height = 260 }) {
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const byDate = new Map();
  records.forEach((r) => {
    const row = byDate.get(r.date) ?? { date: r.date, Confirmed: 0, 'Self-reported': 0 };
    row[r.confirmed ? 'Confirmed' : 'Self-reported'] += r.hours;
    byDate.set(r.date, row);
  });
  const data = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).map((r) => ({ ...r, day: formatShortDate(r.date) }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} />
        <YAxis {...axisProps} unit=" h" width={52} />
        <Tooltip {...tooltipProps} formatter={(v) => `${v} h`} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        <Bar dataKey="Confirmed" stackId="h" fill={colors.primary} maxBarSize={36} />
        <Bar dataKey="Self-reported" stackId="h" fill={colors.yellow} radius={[6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}
