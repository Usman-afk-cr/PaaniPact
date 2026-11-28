import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useChartTheme } from '../../hooks/useChartTheme';
import { currentLocale } from '../../i18n';
import { formatShortDate, tv } from '../../utils/format';

const monthLabel = (key) => new Date(`${key}-01T00:00:00`).toLocaleDateString(currentLocale(), { month: 'short' });

/** Farmers vs owners registered per month (stacked bars). */
export function RegistrationsChart({ data, height = 260 }) {
  const { t } = useTranslation();
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const farmers = t('roles.farmers');
  const owners = t('roles.owners');
  const chartData = data.map((d) => ({ month: monthLabel(d.month), [farmers]: d.farmers, [owners]: d.owners }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="month" {...axisProps} />
        <YAxis {...axisProps} allowDecimals={false} width={44} />
        <Tooltip {...tooltipProps} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: colors.muted }} />
        <Bar dataKey={farmers} stackId="a" fill={colors.series[0]} maxBarSize={36} />
        <Bar dataKey={owners} stackId="a" fill={colors.series[1]} radius={[6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const STATUS_COLOR_INDEX = { Pending: 2, Accepted: 0, 'Alternative Proposed': 1, Rejected: 4, Cancelled: 5, Completed: 3 };

/** Generic donut for { name, value } data; names are translated with tv(). */
export function DonutChart({ data, height = 230, colorFor }) {
  const { colors, tooltipProps } = useChartTheme();
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const color = (entry, i) => colors.series[(colorFor ? colorFor(entry) : i) % colors.series.length];
  return (
    <div className="donut">
      <div className="donut__chart" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip {...tooltipProps} formatter={(value, name) => [value, tv(name)]} />
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="90%" paddingAngle={2} stroke={colors.surface} strokeWidth={2}>
              {data.map((entry, i) => (
                <Cell key={entry.name} fill={color(entry, i)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut__center" aria-hidden="true">
          <span className="donut__value">{total}</span>
        </div>
      </div>
      <ul className="donut__legend">
        {data.map((entry, i) => (
          <li key={entry.name}>
            <span className="donut__swatch" style={{ background: color(entry, i) }} />
            <span className="donut__name">{tv(entry.name)}</span>
            <span className="donut__pct">{entry.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RequestStatusDonut({ data, height }) {
  return <DonutChart data={data.map((d) => ({ name: d.status, value: d.count }))} height={height} colorFor={(entry) => STATUS_COLOR_INDEX[entry.name] ?? 0} />;
}

/** Requests created per week. */
export function RequestsTrendChart({ data, height = 260 }) {
  const { t } = useTranslation();
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const label = t('admin.requestsLabel');
  const chartData = data.map((d) => ({ week: formatShortDate(d.week), [label]: d.count }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="week" {...axisProps} interval="preserveStartEnd" minTickGap={20} />
        <YAxis {...axisProps} allowDecimals={false} width={44} />
        <Tooltip {...tooltipProps} />
        <Line type="monotone" dataKey={label} stroke={colors.series[0]} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Horizontal bars, e.g. most requested tube wells. */
export function HorizontalBarChart({ data, height = 240, labelKey = 'name' }) {
  const { t } = useTranslation();
  const { colors, tooltipProps, axisProps } = useChartTheme();
  const label = t('admin.requestsLabel');
  const chartData = data.map((d) => ({ name: d[labelKey], [label]: d.count ?? d.value }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} horizontal={false} />
        <XAxis type="number" {...axisProps} allowDecimals={false} />
        <YAxis type="category" dataKey="name" {...axisProps} width={150} tickFormatter={(v) => (v.length > 22 ? `${v.slice(0, 21)}…` : v)} />
        <Tooltip {...tooltipProps} />
        <Bar dataKey={label} fill={colors.series[1]} radius={[0, 6, 6, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
