import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, Receipt } from 'lucide-react';
import { Button, Card, DataState, DemoTag, EmptyState, Modal, PageHeader, errorMessage } from '../../components/ui';
import { FairCostReport } from '../../components/domain/FairCostReport';
import { CostItemsEditor } from '../../components/domain/CostItemsEditor';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { costService } from '../../services/costService';
import { sharingService } from '../../services/sharingService';
import { formatDate, formatPKR } from '../../utils/format';

/** FairCost reports: shared bills split by hours used. Owners generate them for completed sessions. */
export default function CostReportsPage() {
  const { user, role } = useAuth();
  const toast = useToast();
  const isOwner = role === 'owner';
  const [selectedId, setSelectedId] = useState('');
  const [generate, setGenerate] = useState(null); // { session, items }
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => Promise.all([costService.getCostReports(), isOwner ? sharingService.listSessions() : Promise.resolve([])]).then(([reports, sessions]) => ({ reports, pending: sessions.filter((s) => s.status === 'Completed' && !s.costReportId) })),
    [user.id],
    { refreshOn: ['costReports', 'sessions'] },
  );
  const report = data?.reports.find((r) => r.id === selectedId) ?? data?.reports[0];

  const startGenerate = async (session) => {
    try {
      const full = await sharingService.getSession(session.id);
      const hours = full.usage.reduce((s, u) => s + u.hours, 0);
      setGenerate({ session: full, items: [{ label: `Tubewell charges (${hours} h × ${formatPKR(full.pricePerHour)})`, amount: Math.round(hours * full.pricePerHour) }] });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const submit = async () => {
    setBusy(true);
    try {
      const created = await costService.generateCostReport(generate.session.id, { components: generate.items.map((c) => ({ label: c.label, amount: Number(c.amount) })) });
      toast.success('FairCost report generated (demo data).');
      setSelectedId(created.id);
      setGenerate(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader title="FairCost Reports" description="Shared tubewell costs split in proportion to the hours each farmer used." actions={<DemoTag>DEMO DATA</DemoTag>} />
      <div className="info-note">
        <Info size={16} aria-hidden="true" />
        <span>Farmer's share = (their hours ÷ total hours) × total cost. Calculated in the browser for the demo; the backend will provide final reports.</span>
      </div>
      <DataState loading={loading} error={error} onRetry={reload}>
        {() => (
          <>
            {isOwner && data.pending.length > 0 && (
              <Card title="Completed sessions without a report" icon={Receipt}>
                <ul className="list-plain">
                  {data.pending.map((s) => (
                    <li key={s.id}>
                      <span className="list-plain__main">
                        <span className="fw-600">{s.title}</span>
                        <span className="text-xs muted" style={{ display: 'block' }}>
                          {s.tubewellName} · {formatDate(s.date)}
                        </span>
                      </span>
                      <Button size="sm" icon={Receipt} onClick={() => startGenerate(s)}>
                        Generate
                      </Button>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {data.reports.length === 0 ? (
              <Card>
                <EmptyState icon={Receipt} title="No FairCost reports yet" message={isOwner ? 'Complete a sharing session (record usage), then generate its report.' : 'Reports appear here after a sharing session you joined is completed.'} action={<Link to={`/${role}/sharing`} className="btn btn--secondary btn--md">Go to Water Sharing</Link>} />
              </Card>
            ) : (
              <div className="grid grid-main-side" style={{ alignItems: 'start' }}>
                <Card>{report && <FairCostReport report={report} highlightId={user.id} />}</Card>
                <Card title="All reports">
                  <ul className="list-plain">
                    {data.reports.map((r) => {
                      const mine = r.lines.find((l) => l.farmerId === user.id);
                      return (
                        <li key={r.id}>
                          <button type="button" className="link-btn list-plain__main" style={{ textAlign: 'start' }} onClick={() => setSelectedId(r.id)} aria-current={r.id === report?.id}>
                            <span className="fw-600">{r.sessionTitle}</span>
                            <span className="text-xs muted" style={{ display: 'block' }}>
                              {formatDate(r.date)} · total {formatPKR(r.totalCost)}
                            </span>
                          </button>
                          {mine && <span className="text-sm fw-600">{formatPKR(mine.amount)}</span>}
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

      <Modal
        open={Boolean(generate)}
        onClose={() => setGenerate(null)}
        title="Generate FairCost report"
        description={generate ? `${generate.session.title} · ${generate.session.usage.length} usage record(s)` : ''}
        footer={
          <Button icon={Receipt} loading={busy} onClick={submit}>
            Generate report
          </Button>
        }
      >
        {generate && <CostItemsEditor items={generate.items} onChange={(items) => setGenerate((g) => ({ ...g, items }))} />}
      </Modal>
    </div>
  );
}
