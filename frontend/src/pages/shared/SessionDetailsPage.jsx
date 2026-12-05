import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ClipboardCheck, ListOrdered, LogIn, LogOut, Receipt, Users, X } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, FormField, Modal, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { AllocationView } from '../../components/domain/AllocationView';
import { FairCostReport } from '../../components/domain/FairCostReport';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { sharingService } from '../../services/sharingService';
import { cropProfileService } from '../../services/cropProfileService';
import { formatDate, formatHours, formatPKR, formatTimeRange } from '../../utils/format';

const STEPS = ['Pending approval', 'Open', 'Allocated', 'Completed'];

/** One sharing session. Available actions depend on the role and the session status. */
export default function SessionDetailsPage() {
  const { id } = useParams();
  const { user, role } = useAuth();
  const toast = useToast();
  const [dialog, setDialog] = useState(null); // 'join' | 'decline' | 'cancel' | 'leave'
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  const { data: s, loading, error, reload } = useAsync(() => sharingService.getSession(id), [id], { refreshOn: ['sessions', 'allocations', 'usage', 'costReports'] });
  const crops = useAsync(() => (role === 'farmer' ? cropProfileService.getMyCropProfiles() : Promise.resolve([])), [role]);

  const run = async (fn, success) => {
    setBusy(true);
    try {
      const result = await fn();
      toast.success(typeof success === 'function' ? success(result) : success);
      setDialog(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const isOwner = role === 'owner'
    && s?.ownerId != null
    && user?.id != null
    && String(s.ownerId) === String(user.id);
  const canManage = isOwner || s?.isCreator;
  const myParticipant = s?.participants.find((participant) => String(participant.farmerId) === String(user.id));
  const myAllocation = s?.allocation?.entries?.find(
    (participant) => String(participant.farmerId) === String(user.id)
  );
  return (
    <div className="page">
      <Link to={`/${role}/sharing`} className="see-all">
        <ArrowLeft size={14} aria-hidden="true" /> Back to Water Sharing
      </Link>
      <DataState loading={loading} error={error} onRetry={reload}>
        {() => {
          const stepIndex = STEPS.indexOf(s.status);
          const requested = s.participants.reduce((sum, p) => sum + p.requestedHours, 0);
          return (
            <>
              <PageHeader title={s.title} description={`${s.tubewellName} Â· ${formatDate(s.date)}, ${formatTimeRange(s.startTime, s.endTime)} (${formatHours(s.totalHours)})`} actions={<Badge value={s.status} dot />} />

              {stepIndex >= 0 && (
                <ol className="stepper">
                  {STEPS.map((step, i) => (
                    <li key={step} className={`stepper__step ${i < stepIndex ? 'stepper__step--done' : ''} ${i === stepIndex ? 'stepper__step--current' : ''}`}>
                      <span className="stepper__dot" aria-hidden="true" />
                      <span className="stepper__label">{step === 'Allocated' ? 'FairTurn allocated' : step}</span>
                    </li>
                  ))}
                </ol>
              )}

              <Card>
                <div className="row wrap">
                  {role === 'farmer' && s.status === 'Open' && !s.isParticipant && (
                    <Button icon={LogIn} disabled={s.isFull} onClick={() => (setForm({ requestedHours: Math.min(1, s.totalHours), cropProfileId: '' }), setDialog('join'))}>
                      {s.isFull ? 'Session full' : 'Join session'}
                    </Button>
                  )}
                  {role === 'farmer'
                    && s.status === 'Allocated'
                    && myAllocation?.status === 'Allocated'
                    && myAllocation.actualMinutes == null && (
                    <Link
                      to={`/${role}/usage?participantId=${myAllocation.participantId}`}
                      className="btn btn--primary btn--md"
                    >
                      Report usage & complete turn
                    </Link>
                  )}
                  {role === 'farmer' && myParticipant && (
                    <Badge value={
                      s.status === 'Completed' || myParticipant.status === 'Completed'
                        ? 'Completed'
                        : myAllocation?.actualMinutes != null
                          ? 'Usage submitted / awaiting Owner confirmation'
                          : myParticipant.status === 'Allocated'
                            ? 'Allocated'
                            : 'Joined / Awaiting Allocation'
                    } />
                  )}
                  {canManage && s.status === 'Open' && (
                    <Button icon={ListOrdered} loading={busy} onClick={() => run(async () => { await sharingService.runFairTurn(id); await reload(); }, 'FairTurn allocation completed successfully.')}>
                      Run FairTurn
                    </Button>
                  )}
                  {['Declined', 'Cancelled'].includes(s.status) && <p className="text-sm muted">This session is {s.status.toLowerCase()}.{s.ownerNote ? ` Note: ${s.ownerNote}` : ''}</p>}
                </div>
              </Card>

              <div className="grid grid-main-side">
                <div className="stack">
                  <Card title="FairTurn schedule" icon={ListOrdered}>
                    {s.allocation ? <AllocationView allocation={s.allocation} highlightId={user.id} /> : <EmptyState icon={ListOrdered} title={myParticipant ? 'Joined / Awaiting Allocation' : 'No schedule yet'} message={myParticipant ? 'Your turn number, priority and schedule will appear here after the Owner runs FairTurn.' : canManage ? 'Run FairTurn when everyone has joined.' : 'The owner will run FairTurn after farmers join.'} />}
                  </Card>
                  {s.costReport && (
                    <Card title="FairCost report" icon={Receipt}>
                      <FairCostReport report={s.costReport} highlightId={user.id} />
                    </Card>
                  )}
                </div>

                <div className="stack">
                  <Card title="Participants" icon={Users} subtitle={`${s.participants.length}/${s.maxParticipants} farmers Â· ${formatHours(requested)} requested of ${formatHours(s.totalHours)}`}>
                    <ul className="list-plain">
                      {s.participants.map((p) => (
                        <li key={p.farmerId}>
                          <span className="list-plain__main">
                            <span className="fw-600">
                              {p.name}
                              {p.farmerId === user.id ? ' (you)' : ''}
                            </span>
                            <span className="text-xs muted" style={{ display: 'block' }}>
                              {[p.cropType && `${p.cropType} (${p.growthStage})`, p.areaAcres && `${p.areaAcres} ac`].filter(Boolean).join(' / ') || 'Crop profile not retained by the current backend'}
                            </span>
                          </span>
                          <span className="text-sm fw-600">{formatHours(p.requestedHours)}</span>
                        </li>
                      ))}
                    </ul>
                    {requested > s.totalHours && <p className="form-hint-warning">Requests exceed the window â€“ FairTurn will scale everyone down proportionally.</p>}
                  </Card>
                  {s.usage.length > 0 && (
                    <Card title="Recorded usage" icon={ClipboardCheck}>
                      <ul className="equipment-list">
                        {s.usage.map((u) => (
                          <li key={u.id}>
                            <span>{u.farmerName}</span>
                            <span className="fw-600">
                              {formatHours(u.hours)}
                              {u.actualWaterM3 == null ? '' : ` · ${u.actualWaterM3} m³`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  )}
                  {isOwner && s.allocation && (
                    <Card title="Usage reports and confirmations" icon={ClipboardCheck}>
                      {s.allocation.entries.length === 0 ? (
                        <p className="text-sm muted">No allocated participant turns are available.</p>
                      ) : (
                        <ul className="list-plain">
                          {s.allocation.entries.map((participant) => {
                            const hasReport = participant.actualMinutes != null;
                            const confirmed = participant.status === 'Completed';
                            const overtimeMinutes = Math.max(
                              0,
                              (participant.actualMinutes ?? 0) - participant.allocatedMinutes
                            );
                            return (
                              <li key={participant.participantId}>
                                <span className="list-plain__main">
                                  <span className="fw-600">{participant.name}</span>
                                  <span className="text-xs muted">
                                    Allocated {formatHours(participant.allocatedHours)}
                                    {hasReport
                                      ? ` · Actual ${formatHours(participant.actualMinutes / 60)} · Overtime ${formatHours(overtimeMinutes / 60)}`
                                      : ' · Awaiting Farmer report'}
                                    {participant.actualWaterM3 == null
                                      ? ''
                                      : ` · ${participant.actualWaterM3} m³`}
                                  </span>
                                </span>
                                {hasReport && (
                                  <div className="row wrap">
                                    <Badge value={confirmed ? 'Confirmed' : 'Awaiting Owner Confirmation'} />
                                    {!confirmed && ['Allocated', 'InProgress'].includes(s.status) && (
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        icon={Check}
                                        loading={busy}
                                        onClick={() => run(async () => {
                                          const result = await sharingService.confirmParticipantUsage(participant.participantId);
                                          await reload();
                                          return result;
                                        }, (result) => result.session_completed
                                          ? 'Usage confirmed; all turns are confirmed and the session is completed.'
                                          : 'Usage confirmed. Remaining allocated turns still need Owner confirmation.')}
                                      >
                                        Confirm usage
                                      </Button>
                                    )}
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </Card>
                  )}
                  <Card title="Details">
                    <ul className="equipment-list">
                      <li>
                        <span>Created by</span>
                        <span>{s.createdBy.name}</span>
                      </li>
                      <li>
                        <span>Owner</span>
                        <span>{s.ownerName}</span>
                      </li>
                      <li>
                        <span>Tubewell rate</span>
                        <span>{formatPKR(s.pricePerHour)}/h</span>
                      </li>
                    </ul>
                    {s.notes && <p className="text-sm muted" style={{ marginTop: 8 }}>{s.notes}</p>}
                  </Card>
                </div>
              </div>

              {/* ---------- Dialogs ---------- */}
              <Modal
                open={dialog === 'join'}
                onClose={() => setDialog(null)}
                title="Join session"
                size="sm"
                footer={
                  <Button icon={LogIn} loading={busy} onClick={() => run(async () => {
                    const result = await sharingService.joinSession(id, {
                      requestedHours: Number(form.requestedHours),
                      cropProfileId: form.cropProfileId || null,
                    });
                    await reload();
                    return result;
                  }, (result) => {
                    const selectedCrop = crops.data?.find((crop) => String(crop.id) === String(form.cropProfileId));
                    const cropLabel = selectedCrop ? selectedCrop.name : 'No crop profile selected';
                    return `${s.title}: requested ${formatHours(Number(form.requestedHours))}; ${cropLabel}; status ${result.participant_status || 'Joined'}. Your FairTurn schedule will appear after the Owner runs allocation.`;
                  })}>
                    Join
                  </Button>
                }
              >
                <div className="stack">
                  <FormField label="Hours you need" required hint={`Window: ${formatHours(s.totalHours)}; already requested: ${formatHours(requested)}`}>
                    {(p) => <input {...p} className="input" type="number" min="0.25" step="0.25" max={s.totalHours} value={form.requestedHours ?? ''} onChange={(e) => setForm((f) => ({ ...f, requestedHours: e.target.value }))} />}
                  </FormField>
                  <FormField label="Crop profile" hint="The current participant table does not retain this selection; FairTurn uses your latest completed AquaCrop simulation.">
                    {(p) => <SelectInput {...p} value={form.cropProfileId ?? ''} onChange={(e) => setForm((f) => ({ ...f, cropProfileId: e.target.value }))} options={(crops.data ?? []).map((c) => ({ value: c.id, label: `${c.name} — ${c.cropType ?? ''}` }))} placeholder="None" />}
                  </FormField>
                </div>
              </Modal>

              <Modal
                open={dialog === 'decline'}
                onClose={() => setDialog(null)}
                title="Decline session"
                size="sm"
                footer={
                  <Button variant="danger" icon={X} loading={busy} onClick={() => run(() => sharingService.declineSession(id, { note: form.note ?? '' }), 'Session declined.')}>
                    Decline
                  </Button>
                }
              >
                <FormField label="Reason (shown to the farmers)">{(p) => <textarea {...p} className="input" rows={2} value={form.note ?? ''} onChange={(e) => setForm({ note: e.target.value })} />}</FormField>
              </Modal>

              <ConfirmDialog open={dialog === 'leave'} title="Leave this session?" message="Your requested hours are removed from the session." confirmLabel="Leave" onConfirm={() => run(() => sharingService.leaveSession(id), 'You left the session.')} onCancel={() => setDialog(null)} loading={busy} />
              <ConfirmDialog open={dialog === 'cancel'} title="Cancel this session?" message="All participants are notified and the reserved slots become free." confirmLabel="Cancel session" onConfirm={() => run(() => sharingService.cancelSession(id), 'Session cancelled.')} onCancel={() => setDialog(null)} loading={busy} />
            </>
          );
        }}
      </DataState>
    </div>
  );
}
