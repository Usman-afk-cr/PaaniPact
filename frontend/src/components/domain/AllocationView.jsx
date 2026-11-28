import { Info } from 'lucide-react';
import { DemoTag } from '../ui';
import { formatDateTime, formatHours, formatTimeRange } from '../../utils/format';
import { useChartTheme } from '../../hooks/useChartTheme';
import './domain.css';

/**
 * Displays a FairTurn allocation: turn order, allocated hours and a timeline bar.
 * Independent of how the allocation was calculated (demo simulation or backend).
 */
export function AllocationView({ allocation, highlightId }) {
  const { colors } = useChartTheme();
  const total = allocation.totalAvailableHours || allocation.entries.reduce((s, e) => s + e.allocatedHours, 0);
  return (
    <div className="stack">
      <div className="row-between wrap">
        <p className="text-sm muted">
          Generated {formatDateTime(allocation.generatedAt)} by {allocation.generatedBy?.name}
        </p>
        {allocation.isDemo && <DemoTag>DEMO ALLOCATION</DemoTag>}
      </div>

      <div className="turn-bar" role="img" aria-label="Turn timeline">
        {allocation.entries.map((e, i) => (
          <span key={e.farmerId} className={`turn-bar__seg ${e.farmerId === highlightId ? 'turn-bar__seg--me' : ''}`} style={{ flexGrow: e.allocatedHours / total, background: colors.series[i % colors.series.length] }} title={`${e.name}: ${formatTimeRange(e.startTime, e.endTime)}`}>
            {e.order}
          </span>
        ))}
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Turn</th>
              <th>Farmer</th>
              <th>Time</th>
              <th className="num">Requested</th>
              <th className="num">Allocated</th>
              <th className="num">Priority</th>
              <th>Why</th>
            </tr>
          </thead>
          <tbody>
            {allocation.entries.map((e) => (
              <tr key={e.farmerId} className={e.farmerId === highlightId ? 'is-selected' : ''}>
                <td>#{e.order}</td>
                <td className="fw-600">
                  {e.name}
                  {e.farmerId === highlightId ? ' (you)' : ''}
                </td>
                <td>{formatTimeRange(e.startTime, e.endTime)}</td>
                <td className="num">{formatHours(e.requestedHours)}</td>
                <td className="num fw-600">{formatHours(e.allocatedHours)}</td>
                <td className="num">{e.priorityScore}</td>
                <td className="activity-cell text-xs muted">{e.reasons?.join(' · ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {allocation.notes?.length > 0 && (
        <div className="info-note">
          <Info size={16} aria-hidden="true" />
          <div>
            {allocation.notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
            {allocation.isDemo && <p>This schedule comes from a simplified demo heuristic, not the final FairTurn algorithm.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
