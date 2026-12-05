import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Receipt } from 'lucide-react';
import {
  Card,
  DataState,
  EmptyState,
  PageHeader,
} from '../../components/ui';
import { FairCostReport } from '../../components/domain/FairCostReport';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { costService } from '../../services/costService';
import { formatDate, formatPKR } from '../../utils/format';

export default function CostReportsPage() {
  const { user, role } = useAuth();
  const [selectedId, setSelectedId] = useState('');

  const { data, loading, error, reload } = useAsync(
    () => costService.getCostReports(),
    [user?.id, role],
    { refreshOn: ['sessions', 'allocations', 'usage', 'costReports'] },
  );

  const reports = data ?? [];
  const report = reports.find((r) => r.id === selectedId) ?? reports[0];

  return (
    <div className="page">
      <PageHeader
        title="FairCost Reports"
        description="Final shared tubewell costs calculated by the PaaniPact backend."
      />

      <div className="info-note">
        <Receipt size={16} aria-hidden="true" />
        <span>
          Reports use persisted participant shares. Fixed costs are allocated by FairTurn minutes;
          variable costs use complete recorded water-volume readings or the allocated-minute fallback.
          Confirmed overtime is added at the tubewell hourly rate. Payment status is not stored by the
          current database and is shown as not tracked.
        </span>
      </div>

      <DataState loading={loading} error={error} onRetry={reload}>
        {() => (
          <>
            {reports.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Receipt}
                  title="No completed FairCost reports"
                  message="Reports will appear here automatically after a shared water session is completed."
                  action={
                    <Link
                      to={`/${role}/sharing`}
                      className="btn btn--secondary btn--md"
                    >
                      Go to Water Sharing
                    </Link>
                  }
                />
              </Card>
            ) : (
              <div className="grid grid-main-side" style={{ alignItems: 'start' }}>
                <Card>
                  {report && (
                    <FairCostReport
                      report={report}
                      highlightId={user?.id}
                    />
                  )}
                </Card>

                <Card title="All reports">
                  <ul className="list-plain">
                    {reports.map((r) => {
                      const mine = r.lines.find(
                        (line) => String(line.farmerId) === String(user?.id)
                      );

                      return (
                        <li key={r.id}>
                          <button
                            type="button"
                            className="link-btn list-plain__main"
                            style={{ textAlign: 'start' }}
                            onClick={() => setSelectedId(r.id)}
                            aria-current={r.id === report?.id}
                          >
                            <span className="fw-600">{r.sessionTitle}</span>
                            <span className="text-xs muted" style={{ display: 'block' }}>
                              {formatDate(r.date)} · {r.isIndividual ? 'Your cost' : 'Total'} {formatPKR(r.totalCost)}
                            </span>
                          </button>

                          {mine && (
                            <span className="text-sm fw-600">
                              {formatPKR(mine.amount)}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              </div>
            )}
          </>
        )}
      </DataState>
    </div>
  );
}
