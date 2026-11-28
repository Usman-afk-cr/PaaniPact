import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Recharts draws SVG and needs real colour values, not CSS variables.
 * This hook reads the current theme's CSS variables (defined in styles/theme.css)
 * and re-reads them whenever the theme changes – so charts follow light/dark mode
 * without any colours being hardcoded in chart components.
 */
const read = () => {
  const styles = getComputedStyle(document.documentElement);
  const v = (name) => styles.getPropertyValue(name).trim();
  return {
    series: [v('--chart-1'), v('--chart-2'), v('--chart-3'), v('--chart-4'), v('--chart-5'), v('--chart-6')],
    grid: v('--chart-grid'),
    axis: v('--chart-axis'),
    text: v('--color-text'),
    muted: v('--color-text-muted'),
    surface: v('--color-surface'),
    border: v('--color-border'),
    primary: v('--color-primary'),
    blue: v('--color-blue'),
    yellow: v('--color-yellow'),
    danger: v('--color-danger'),
  };
};

export function useChartTheme() {
  const { theme } = useTheme();
  const [colors, setColors] = useState(read);

  useEffect(() => {
    setColors(read());
  }, [theme]);

  /** Shared props for <Tooltip> so all charts look the same. */
  const tooltipProps = {
    contentStyle: {
      background: colors.surface,
      border: `1px solid ${colors.border}`,
      borderRadius: 10,
      color: colors.text,
      fontSize: 13,
      boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
    },
    labelStyle: { color: colors.text, fontWeight: 600, marginBottom: 4 },
    itemStyle: { color: colors.text, padding: 0 },
    cursor: { fill: colors.grid, opacity: 0.6 },
  };

  const axisProps = {
    stroke: colors.axis,
    tick: { fill: colors.axis, fontSize: 12 },
    tickLine: false,
    axisLine: { stroke: colors.grid },
  };

  return { colors, tooltipProps, axisProps };
}
