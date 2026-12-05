import { Info } from 'lucide-react';
import { formatDateTime, formatHours, formatTimeRange } from '../../utils/format';
import { useChartTheme } from '../../hooks/useChartTheme';
import './domain.css';

/**
 * Displays a FairTurn allocation: turn order, allocated hours and a timeline bar.
 * Independent of how the allocation was calculated (demo simulation or backend).
 */
export function AllocationView({ allocation, highlightId }) {
  const { colors } = useChartTheme();
  const entries = Array.isArray(allocation?.entries) ? allocation.entries : [];
  const total = Number(allocation?.totalAvailableHours) || entries.reduce((s, e) => s + Number(e.allocatedHours || 0), 0);
  return (
    <div className="stack">
      {allocation.session_status && (
        <p className="text-sm muted">Allocation status: {allocation.session_status}</p>
      )}
      {(allocation.generatedAt || allocation.generatedBy?.name) && (
        <div className="row-between wrap">
          <p className="text-sm muted">
            {allocation.generatedAt ? `Generated ${formatDateTime(allocation.generatedAt)}` : ''}
            {allocation.generatedAt && allocation.generatedBy?.name ? ' by ' : ''}
            {allocation.generatedBy?.name ?? ''}
          </p>
        </div>
      )}

      <div className="turn-bar" role="img" aria-label="Turn timeline">
        {entries.map((e, i) => (
          <span key={e.farmerId} className={`turn-bar__seg ${String(e.farmerId) === String(highlightId) ? 'turn-bar__seg--me' : ''}`} style={{ flexGrow: total > 0 ? e.allocatedHours / total : 0, background: colors.series[i % colors.series.length] }} title={`${e.name}: ${formatTimeRange(e.startTime, e.endTime)}`}>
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
            {entries.map((e) => (
              <tr key={e.farmerId} className={String(e.farmerId) === String(highlightId) ? 'is-selected' : ''}>
                <td>#{e.order}</td>
                <td className="fw-600">
                  {e.name}
                  {String(e.farmerId) === String(highlightId) ? ' (you)' : ''}
                </td>
                <td>{formatTimeRange(e.startTime, e.endTime)}</td>
                <td className="num">{formatHours(e.requestedHours)}</td>
                <td className="num fw-600">{formatHours(e.allocatedHours)}</td>
                <td className="num">{e.priorityScore == null ? '—' : e.priorityScore}</td>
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
