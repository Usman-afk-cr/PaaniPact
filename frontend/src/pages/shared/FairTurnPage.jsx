import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, ListOrdered, Users } from 'lucide-react';
import { Badge, Button, Card, DataState, DemoTag, EmptyState, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { AllocationView } from '../../components/domain/AllocationView';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { sharingService } from '../../services/sharingService';
import { formatDate, formatHours, formatTimeRange } from '../../utils/format';

/** FairTurn: pick a sharing session to view (or run) its turn allocation. */
export default function FairTurnPage() {
  const { user, role } = useAuth();
  const toast = useToast();
  const [sessionId, setSessionId] = useState('');
  const [busy, setBusy] = useState(false);
  const sessions = useAsync(() => sharingService.listSessions(), [], { refreshOn: ['sessions'] });
  const relevant = (sessions.data ?? []).filter((s) => (role === 'owner' || s.isParticipant) && ['Open', 'Allocated', 'Completed'].includes(s.status));
  const selectedId = sessionId || relevant.find((s) => s.status !== 'Completed')?.id || relevant[0]?.id || '';
  const detail = useAsync(() => (selectedId ? sharingService.getSession(selectedId) : Promise.resolve(null)), [selectedId], { refreshOn: ['sessions', 'allocations'] });
  const s = detail.data;
  const canRun = s && ['Open', 'Allocated'].includes(s.status) && (s.ownerId === user.id || s.isCreator);

  const runFairTurn = async () => {
    setBusy(true);
    try {
      await sharingService.runFairTurn(s.id);
      toast.success('FairTurn schedule generated (demo allocation).');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader title="FairTurn Allocation" description="Fair turn order and hours for farmers sharing one tubewell window." actions={<DemoTag>DEMO ALLOCATION</DemoTag>} />
      <div className="info-note">
        <Info size={16} aria-hidden="true" />
        <span>Demo rule: priority = 45% growth-stage weight + 30% crop water sensitivity + 25% water stress (days since last irrigation). If requests exceed the window, everyone is scaled proportionally. The final algorithm will come from the backend.</span>
      </div>
      <DataState
        loading={sessions.loading}
        error={sessions.error}
        onRetry={sessions.reload}
        isEmpty={relevant.length === 0}
        empty={<Card><EmptyState icon={Users} title="No sharing sessions" message={role === 'owner' ? 'Approve a sharing session at one of your tubewells first.' : 'Join or create a sharing session first.'} action={<Link to={`/${role}/sharing`} className="btn btn--primary btn--md">Go to Water Sharing</Link>} /></Card>}
      >
        {() => (
          <>
            <Card>
              <div className="toolbar">
                <SelectInput aria-label="Session" value={selectedId} onChange={(e) => setSessionId(e.target.value)} options={relevant.map((x) => ({ value: x.id, label: `${x.title} – ${formatDate(x.date)} (${x.status})` }))} />
                {canRun && (
                  <Button icon={ListOrdered} loading={busy} onClick={runFairTurn}>
                    {s.allocation ? 'Re-run FairTurn' : 'Run FairTurn'}
                  </Button>
                )}
                {s && (
                  <Link to={`/${role}/sharing/${s.id}`} className="btn btn--ghost btn--md">
                    Open session
                  </Link>
                )}
              </div>
            </Card>
            <DataState loading={detail.loading} error={detail.error} onRetry={detail.reload}>
              {() =>
                s && (
                  <div className="grid grid-main-side" style={{ alignItems: 'start' }}>
                    <Card title="Schedule" icon={ListOrdered}>
                      {s.allocation ? <AllocationView allocation={s.allocation} highlightId={user.id} /> : <EmptyState icon={ListOrdered} title="Not allocated yet" message={canRun ? 'Run FairTurn to generate the schedule.' : 'The owner or session creator will run FairTurn.'} />}
                    </Card>
                    <Card title="Requests" icon={Users} subtitle={`${s.tubewellName} · ${formatTimeRange(s.startTime, s.endTime)} · ${formatHours(s.totalHours)} available`}>
                      <ul className="list-plain">
                        {s.participants.map((p) => (
                          <li key={p.farmerId}>
                            <span className="list-plain__main">
                              <span className="fw-600">{p.name}</span>
                              <span className="text-xs muted" style={{ display: 'block' }}>
                                {p.cropType ? `${p.cropType} · ${p.growthStage}` : 'No crop profile'}
                              </span>
                            </span>
                            <Badge variant="blue">{formatHours(p.requestedHours)}</Badge>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </div>
                )
              }
            </DataState>
          </>
        )}
      </DataState>
    </div>
  );
}
