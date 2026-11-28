import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useChartTheme } from '../../hooks/useChartTheme';
import { formatNumber, tv } from '../../utils/format';

/** Donut chart of cultivated area per crop, with an interactive legend. */
export function CropDistributionChart({ crops, height = 220 }) {
  const { t } = useTranslation();
  const { colors, tooltipProps } = useChartTheme();
  const [activeIndex, setActiveIndex] = useState(null);

  // Combine crops with the same name and sort by area.
  const totals = crops.reduce((acc, crop) => {
    acc[crop.name] = (acc[crop.name] || 0) + Number(crop.areaAcres || 0);
    return acc;
  }, {});
  const data = Object.entries(totals)
    .map(([name, value]) => ({ name: tv(name), value }))
    .sort((a, b) => b.value - a.value);
  const totalArea = data.reduce((sum, d) => sum + d.value, 0);
  const colorFor = (i) => colors.series[i % colors.series.length];

  return (
    <div className="donut">
      <div className="donut__chart" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip {...tooltipProps} formatter={(value, name) => [t('format.acres', { value }), name]} />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={2}
              stroke={colors.surface}
              strokeWidth={2}
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={colorFor(index)} opacity={activeIndex === null || activeIndex === index ? 1 : 0.35} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut__center" aria-hidden="true">
          <span className="donut__value">{formatNumber(totalArea)}</span>
          <span className="donut__label">{t('charts.acres')}</span>
        </div>
      </div>
      <ul className="donut__legend">
        {data.map((entry, index) => (
          <li
            key={entry.name}
            onMouseEnter={() => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(null)}
            className={activeIndex !== null && activeIndex !== index ? 'is-dimmed' : ''}
          >
            <span className="donut__swatch" style={{ background: colorFor(index) }} />
            <span className="donut__name">{entry.name}</span>
            <span className="donut__pct">{totalArea ? Math.round((entry.value / totalArea) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
