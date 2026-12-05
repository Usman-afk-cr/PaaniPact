import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Droplets, Gauge, Timer } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataState,
  EmptyState,
  FormField,
  Modal,
  PageHeader,
  SelectInput,
  StatCard,
  errorMessage,
} from '../../components/ui';
import { UsageChart } from '../../components/charts/UsageChart';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { usageService } from '../../services/usageService';
import {
  formatDate,
  formatHours,
  formatLiters,
  formatNumber,
} from '../../utils/format';

const today = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

const statusLabel = (turn) => {
  if (turn.status === 'Confirmed') return 'Completed / Usage Confirmed';
  if (turn.status === 'Awaiting Confirmation') return 'Usage Recorded / Awaiting Owner Confirmation';
  if (turn.status === 'Completed - No Usage Recorded') return turn.status;
  if (turn.status === 'Awaiting Allocation') return turn.status;
  if (turn.participantStatus === 'Allocated') return 'Allocated / Awaiting Farmer Report';
  return 'Awaiting Farmer Report';
};

export default function UsagePage() {
  const { user, role } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const routedParticipantId = searchParams.get('participantId');
  const openedParticipantId = useRef(null);
  const isOwner = role === 'owner';
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState('');
  const [form, setForm] = useState({
    actualMinutes: '',
    actualWaterM3: '',
    usageDate: today(),
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);

  const {
    data,
    loading,
    error,
    reload,
  } = useAsync(
    () => usageService.getSharedUsageOverview(),
    [user?.id, role],
    { refreshOn: ['usage', 'sessions', 'allocations', 'costReports'] },
  );

  const turns = data?.turns ?? [];
  const usage = data?.usage ?? [];
  const eligibleTurns = useMemo(
    () => turns.filter((turn) =>
      ['Allocated', 'InProgress'].includes(turn.sessionStatus)
      && turn.participantStatus === 'Allocated'
      && turn.actualMinutes == null
      && turn.allocatedMinutes > 0
    ),
    [turns],
  );
  const selectedTurn = eligibleTurns.find(
    (turn) => String(turn.participantId) === String(selectedParticipantId)
  );

  const totals = useMemo(() => {
    const recordsWithVolume = usage.filter((turn) => turn.litres != null);
    return {
      hours: usage.reduce((sum, turn) => sum + (turn.hours ?? 0), 0),
      litres: recordsWithVolume.length
        ? recordsWithVolume.reduce((sum, turn) => sum + turn.litres, 0)
        : null,
      pending: turns.filter((turn) => turn.status === 'Awaiting Confirmation').length,
      submitted: usage.length,
      completed: turns.filter((turn) => turn.status === 'Confirmed').length,
    };
  }, [turns, usage]);

  const openReport = (turn = eligibleTurns[0]) => {
    if (!turn) return;
    setSelectedParticipantId(String(turn.participantId));
    setForm({
      actualMinutes: String(turn.allocatedMinutes),
      actualWaterM3: '',
      usageDate: today(),
      notes: '',
    });
    setDialogOpen(true);
  };

  useEffect(() => {
    if (loading || !routedParticipantId || openedParticipantId.current === routedParticipantId) {
      return;
    }
    const turn = eligibleTurns.find(
      (item) => String(item.participantId) === String(routedParticipantId)
    );
    if (turn) {
      openedParticipantId.current = routedParticipantId;
      openReport(turn);
    }
  }, [loading, eligibleTurns, routedParticipantId]);

  const selectTurn = (participantId) => {
    const turn = eligibleTurns.find(
      (item) => String(item.participantId) === String(participantId)
    );
    setSelectedParticipantId(String(participantId));
    setForm((current) => ({
      ...current,
      actualMinutes: turn ? String(turn.allocatedMinutes) : '',
    }));
  };

  const submitReport = async () => {
    if (!selectedTurn) {
      toast.error('Select an allocated turn that has not already been reported.');
      return;
    }

    const actualMinutes = Number(form.actualMinutes);
    const actualWaterM3 = form.actualWaterM3 === ''
      ? null
      : Number(form.actualWaterM3);
    if (!Number.isFinite(actualMinutes) || actualMinutes <= 0) {
      toast.error('Actual usage must be greater than zero minutes.');
      return;
    }
    if (
      actualWaterM3 !== null
      && (!Number.isFinite(actualWaterM3) || actualWaterM3 < 0)
    ) {
      toast.error('Water volume must be zero or greater.');
      return;
    }
    if (!form.usageDate) {
      toast.error('Select the usage date.');
      return;
    }

    setSubmitting(true);
    try {
      await usageService.submitSharedUsage({
        participantId: selectedTurn.participantId,
        actualMinutes,
        actualWaterM3,
        usageDate: form.usageDate,
        notes: form.notes,
      });
      toast.success('Turn usage submitted. It is complete and awaiting Owner confirmation.');
      setDialogOpen(false);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmReport = async (turn) => {
    setConfirmingId(turn.participantId);
    try {
      const result = await usageService.confirmSharedUsage(turn.participantId);
      toast.success(
        result?.session_completed
          ? 'Usage confirmed. All turns are confirmed and the session is complete.'
          : 'Usage confirmed. The session remains open for remaining participant confirmations.'
      );
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setConfirmingId(null);
    }
  };

  const overtimeMinutes = Math.max(
    0,
    Number(form.actualMinutes || 0) - (selectedTurn?.allocatedMinutes ?? 0)
  );

  return (
    <div className="page">
      <PageHeader
        title="Water Usage"
        description={isOwner
          ? 'Review shared-session turn reports, confirm usage, and finalize FairCost when every allocated turn is confirmed.'
          : 'Report actual usage for your allocated shared-session turn and track Owner confirmation.'}
        actions={role === 'farmer' && (
          <Button
            icon={Check}
            onClick={() => openReport()}
            disabled={!eligibleTurns.length || loading}
          >
            Report Usage
          </Button>
        )}
      />

      <DataState loading={loading} error={error} onRetry={reload}>
        {() => (
          <>
            {role === 'farmer' && eligibleTurns.length === 0 && (
              <div className="info-note">
                <Gauge size={16} aria-hidden="true" />
                <span>
                  {totals.pending > 0
                    ? 'Your submitted report is awaiting Owner confirmation.'
                                : turns.some((turn) => turn.participantStatus === 'Joined')
                                  ? 'You have joined a session and are awaiting allocation. Your turn becomes reportable after the Owner runs FairTurn.'
                    : turns.length > 0
                      ? 'You have no unreported allocated turn. A new report becomes available after another FairTurn allocation.'
                      : 'No allocated, unreported turn is available. Join an open session and wait for the Owner to run FairTurn before submitting usage.'}
                </span>
              </div>
            )}

            <div className="grid grid-3">
              <StatCard
                icon={Timer}
                label="Submitted usage hours"
                value={formatHours(totals.hours)}
                tone="green"
              />
              <StatCard
                icon={Droplets}
                label="Recorded water volume"
                value={formatLiters(totals.litres)}
                hint="sum of available volume readings"
                tone="blue"
              />
              <StatCard
                icon={Gauge}
                label="Awaiting confirmation"
                value={totals.pending}
                tone="yellow"
              />
              <StatCard
                icon={Check}
                label="Submitted reports"
                value={totals.submitted}
                tone="blue"
              />
              <StatCard
                icon={Check}
                label="Confirmed turns"
                value={totals.completed}
                tone="green"
              />
            </div>

            {usage.length > 0 && (
              <Card title="Usage by day">
                <UsageChart records={usage} />
              </Card>
            )}

            <Card title="Shared-session turn history">
              {turns.length === 0 ? (
                <EmptyState
                  icon={Gauge}
                  title="No allocated turns yet"
                  message={isOwner
                    ? 'Allocated participant turns will appear here for your sessions.'
                    : 'Your allocated turns and submitted usage reports will appear here.'}
                  action={
                    <Link to={`/${role}/sharing`} className="btn btn--secondary btn--md">
                      Go to Water Sharing
                    </Link>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Session</th>
                        {isOwner && <th>Farmer</th>}
                        <th>Tubewell</th>
                        <th>Session status</th>
                        <th>Session date</th>
                        <th>Reported date</th>
                        <th className="num">Allocated</th>
                        <th className="num">Actual</th>
                        <th className="num">Overtime</th>
                        <th className="num">Water</th>
                        <th>Notes</th>
                        <th>Status</th>
                        {isOwner && <th />}
                      </tr>
                    </thead>
                    <tbody>
                      {turns.map((turn) => (
                        <tr key={turn.participantId}>
                          <td>
                            <Link to={`/${role}/sharing/${turn.sessionId}`}>
                              {turn.sessionTitle} ({turn.sessionId})
                            </Link>
                          </td>
                          {isOwner && <td>{turn.farmerName}</td>}
                          <td>{turn.tubewellName}</td>
                          <td><Badge value={turn.sessionStatus} /></td>
                          <td>{turn.sessionDate ? formatDate(turn.sessionDate) : '—'}</td>
                          <td>{turn.date ? formatDate(turn.date) : '—'}</td>
                          <td className="num">{formatHours(turn.allocatedHours)}</td>
                          <td className="num">
                            {turn.hours == null ? '—' : formatHours(turn.hours)}
                          </td>
                          <td className={`num ${turn.overtimeMinutes > 0 ? 'form-hint-warning' : ''}`}>
                            {turn.overtimeMinutes > 0
                              ? formatHours(turn.overtimeHours)
                              : formatHours(0)}
                          </td>
                          <td className="num">
                            {turn.litres == null
                              ? '—'
                              : `${formatNumber(turn.litres)} L`}
                          </td>
                          <td>{turn.notes || '—'}</td>
                          <td><Badge value={statusLabel(turn)} /></td>
                          {isOwner && (
                            <td>
                              {turn.status === 'Awaiting Confirmation' && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  icon={Check}
                                  loading={confirmingId === turn.participantId}
                                  disabled={confirmingId !== null}
                                  onClick={() => confirmReport(turn)}
                                >
                                  Confirm
                                </Button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}
      </DataState>

      <Modal
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Report Usage and Complete Turn"
        description="Submitting records your actual usage and marks your turn complete, pending Owner confirmation."
        size="sm"
        footer={(
          <Button
            icon={Check}
            loading={submitting}
            disabled={!selectedTurn || !form.actualMinutes || !form.usageDate}
            onClick={submitReport}
          >
            Submit usage report
          </Button>
        )}
      >
        {selectedTurn ? (
          <div className="stack">
            <FormField label="Shared session">
              <p className="input input--readonly">
                {selectedTurn.sessionTitle} ({selectedTurn.sessionId}) · {selectedTurn.tubewellName}
              </p>
            </FormField>
            {eligibleTurns.length > 1 && (
              <FormField label="Allocated turn">
                {(props) => (
                  <SelectInput
                    {...props}
                    value={selectedParticipantId}
                    onChange={(event) => selectTurn(event.target.value)}
                    options={eligibleTurns.map((turn) => ({
                      value: turn.participantId,
                      label: `${turn.sessionTitle} (${turn.sessionId}) · ${formatHours(turn.allocatedHours)} allocated`,
                    }))}
                  />
                )}
              </FormField>
            )}
            <FormField label="Allocated duration">
              <p className="input input--readonly">{formatHours(selectedTurn.allocatedHours)}</p>
            </FormField>
            <FormField label="Actual usage (minutes)" required>
              {(props) => (
                <input
                  {...props}
                  className="input"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.actualMinutes}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    actualMinutes: event.target.value,
                  }))}
                />
              )}
            </FormField>
            <p className={overtimeMinutes > 0 ? 'form-hint-warning' : 'text-xs muted'}>
              {overtimeMinutes > 0
                ? `Overtime: ${formatHours(overtimeMinutes / 60)}`
                : 'No overtime'}
            </p>
            <FormField label="Actual water volume (m³)" hint="Optional; the dashboard also shows liters.">
              {(props) => (
                <input
                  {...props}
                  className="input"
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.actualWaterM3}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    actualWaterM3: event.target.value,
                  }))}
                />
              )}
            </FormField>
            <FormField label="Usage date" required>
              {(props) => (
                <input
                  {...props}
                  className="input"
                  type="date"
                  value={form.usageDate}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    usageDate: event.target.value,
                  }))}
                />
              )}
            </FormField>
            <FormField label="Notes">
              {(props) => (
                <textarea
                  {...props}
                  className="input"
                  rows={3}
                  maxLength={500}
                  value={form.notes}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))}
                />
              )}
            </FormField>
          </div>
        ) : (
          <EmptyState
            icon={Gauge}
            title="No eligible turn"
            message="A Farmer can submit usage only for their own allocated turn before a report has been submitted."
          />
        )}
      </Modal>
    </div>
  );
}
