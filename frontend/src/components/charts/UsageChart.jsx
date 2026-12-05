import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatShortDate } from '../../utils/format';

/** Actual hours of water used per day, split by record source. */
export function UsageChart({ records, height = 260 }) {
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const byDate = new Map();
  records.forEach((r) => {
    const row = byDate.get(r.date) ?? { date: r.date, Recorded: 0, Confirmed: 0, 'Self-reported': 0 };
    const category = r.source === 'session' ? 'Recorded' : r.confirmed ? 'Confirmed' : 'Self-reported';
    row[category] += r.hours;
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
        <Bar dataKey="Recorded" stackId="h" fill={colors.series[0]} maxBarSize={36} />
        <Bar dataKey="Confirmed" stackId="h" fill={colors.primary} maxBarSize={36} />
        <Bar dataKey="Self-reported" stackId="h" fill={colors.yellow} radius={[6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}
