import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatPKR, tv } from '../../utils/format';

/** Monthly price history for one crop across several markets. */
export function PriceTrendChart({ data, height = 280 }) {
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const markets = data.length ? Object.keys(data[0]).filter((key) => key !== 'month') : [];
  // Show market names in the current language (the data keys stay in English).
  const chartData = data.map((point) => Object.fromEntries(Object.entries(point).map(([k, v]) => [k === 'month' ? k : tv(k), v])));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="month" {...axisProps} tickFormatter={tv} />
        <YAxis {...axisProps} width={64} domain={['auto', 'auto']} tickFormatter={(v) => v.toLocaleString('en-PK')} />
        <Tooltip {...tooltipProps} labelFormatter={tv} formatter={(value) => formatPKR(value)} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        {markets.map((market, i) => (
          <Line key={market} type="monotone" dataKey={tv(market)} stroke={colors.series[i % colors.series.length]} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
