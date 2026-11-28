import { Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatShortDate } from '../../utils/format';

/** Soil moisture over time with the optimal band shaded. */
export function MoistureTrendChart({ data, optimalMin, optimalMax, height = 240 }) {
  const { t } = useTranslation();
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const chartData = data.map((d) => ({ date: formatShortDate(d.date), Moisture: d.moisture }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="moistureFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.blue} stopOpacity={0.35} />
            <stop offset="100%" stopColor={colors.blue} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <ReferenceArea y1={optimalMin} y2={optimalMax} fill={colors.primary} fillOpacity={0.08} stroke="none" />
        <XAxis dataKey="date" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
        <YAxis {...axisProps} unit="%" domain={[0, 60]} width={50} />
        <Tooltip {...tooltipProps} formatter={(value) => [`${value}%`, t('charts.moisture')]} />
        <Area type="monotone" dataKey="Moisture" stroke={colors.blue} strokeWidth={2.5} fill="url(#moistureFill)" dot={false} activeDot={{ r: 5 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
