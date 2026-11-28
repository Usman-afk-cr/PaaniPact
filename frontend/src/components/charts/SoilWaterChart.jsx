import { Area, Bar, CartesianGrid, ComposedChart, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';

/** AquaCrop projection: soil water (%) over 14 days with the 50% irrigation threshold and rain. */
export function SoilWaterChart({ projection, height = 260 }) {
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const data = projection.map((p) => ({ day: `Day ${p.day}`, 'Soil water (%)': p.soilWaterPct, 'Rain (mm)': p.rainMm }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="soilWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.primary} stopOpacity={0.35} />
            <stop offset="100%" stopColor={colors.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} interval={1} />
        <YAxis yAxisId="pct" {...axisProps} domain={[0, 100]} unit="%" width={52} />
        <YAxis yAxisId="mm" orientation="right" {...axisProps} width={36} />
        <Tooltip {...tooltipProps} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        <ReferenceLine yAxisId="pct" y={50} stroke={colors.danger} strokeDasharray="6 4" label={{ value: 'Irrigate below 50%', fill: colors.danger, fontSize: 11, position: 'insideTopRight' }} />
        <Bar yAxisId="mm" dataKey="Rain (mm)" fill={colors.blue} radius={[4, 4, 0, 0]} maxBarSize={18} />
        <Area yAxisId="pct" type="monotone" dataKey="Soil water (%)" stroke={colors.primary} strokeWidth={2.5} fill="url(#soilWater)" dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
