import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatPKR, tv } from '../../utils/format';

/** Current price of one crop in each market; the best (highest) price is highlighted. */
export function MarketComparisonChart({ rows, height = 280 }) {
  const { t } = useTranslation();
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const data = rows.map((r) => ({ market: tv(r.market), price: r.currentPrice }));
  const best = Math.max(...data.map((d) => d.price));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="market" {...axisProps} />
        <YAxis {...axisProps} width={64} domain={['auto', 'auto']} tickFormatter={(v) => v.toLocaleString('en-PK')} />
        <Tooltip {...tooltipProps} formatter={(value) => [formatPKR(value), t('charts.price')]} />
        <Bar dataKey="price" radius={[6, 6, 0, 0]} maxBarSize={48}>
          {data.map((d) => (
            <Cell key={d.market} fill={d.price === best ? colors.series[0] : colors.series[3]} opacity={d.price === best ? 1 : 0.55} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
