import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, ListOrdered, Users } from 'lucide-react';
import { Badge, Button, Card, DataState, EmptyState, PageHeader, SelectInput, errorMessage } from '../../components/ui';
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
  const allocationInFlight = useRef(false);
  const sessions = useAsync(() => sharingService.listSessions(), [], { refreshOn: ['sessions'] });
  const relevant = (sessions.data ?? []).filter((s) => (role === 'owner' || s.isParticipant) && ['Open', 'Allocated', 'Completed'].includes(s.status));
  const selectedId = sessionId || relevant.find((s) => s.status !== 'Completed')?.id || relevant[0]?.id || '';
  const detail = useAsync(() => (selectedId ? sharingService.getSession(selectedId) : Promise.resolve(null)), [selectedId], { refreshOn: ['sessions', 'allocations'] });
  const s = detail.data;
  const isOwner = s && String(role).toLowerCase() === 'owner' && (
    s.isOwner ||
    s.isCreator ||
    (user?.id !== undefined && String(s.ownerId) === String(user.id))
  );
  const canRun = isOwner && s.status === 'Open' && s.participants.length > 0;
  const cannotRunMessage = s?.status === 'Open' && s.participants.length === 0
    ? 'At least one farmer must join before allocation.'
    : 'Only the tubewell owner can run FairTurn.';

  const runFairTurn = async () => {
    if (!canRun || allocationInFlight.current) return;
    allocationInFlight.current = true;
    setBusy(true);
    try {
      const allocation = await sharingService.runFairTurn(s.id);
      if (!allocation.entries.length) {
        throw new Error('The backend returned no allocation participants.');
      }

      detail.setData((current) => current && ({
        ...current,
        status: allocation.session_status || 'Allocated',
        allocation,
      }));

      try {
        const refreshed = await sharingService.getSession(s.id);
        if (!refreshed.allocation?.entries.length) {
          throw new Error('The persisted allocation contains no participants.');
        }
        detail.setData(refreshed);
        sessions.setData((current) => current?.map((session) => (
          String(session.id) === String(refreshed.id)
            ? { ...session, status: refreshed.status }
            : session
        )) ?? current);
        await sessions.reload();
        toast.success('FairTurn allocation saved and schedule refreshed.');
      } catch (refreshError) {
        toast.error(`FairTurn was saved, but the persisted schedule could not be refreshed: ${errorMessage(refreshError)}`);
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      allocationInFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader title="FairTurn Allocation" description="Fair turn order and hours calculated by the PaaniPact backend." />
      <div className="info-note">
        <Info size={16} aria-hidden="true" />
        <span>Priority uses the latest completed AquaCrop indicators for each participating farmer. Allocation is capacity-aware and respects each farmer's requested minutes.</span>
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
                    Run FairTurn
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
                      {s.allocation ? <AllocationView allocation={s.allocation} highlightId={user.id} /> : <EmptyState icon={ListOrdered} title={canRun ? 'Not allocated yet' : 'FairTurn unavailable'} message={canRun ? 'Run FairTurn to generate the schedule.' : cannotRunMessage} />}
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
