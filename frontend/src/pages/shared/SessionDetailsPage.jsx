import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ClipboardCheck, ListOrdered, LogIn, LogOut, Receipt, Users, X } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, FormField, Modal, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { AllocationView } from '../../components/domain/AllocationView';
import { FairCostReport } from '../../components/domain/FairCostReport';
import { CostItemsEditor } from '../../components/domain/CostItemsEditor';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { sharingService } from '../../services/sharingService';
import { costService } from '../../services/costService';
import { cropProfileService } from '../../services/cropProfileService';
import { formatDate, formatHours, formatPKR, formatTimeRange } from '../../utils/format';

const STEPS = ['Pending approval', 'Open', 'Allocated', 'Completed'];

/** One sharing session. Available actions depend on the role and the session status. */
export default function SessionDetailsPage() {
  const { id } = useParams();
  const { user, role } = useAuth();
  const toast = useToast();
  const [dialog, setDialog] = useState(null); // 'join' | 'usage' | 'cost' | 'decline' | 'cancel' | 'leave'
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  const { data: s, loading, error, reload } = useAsync(() => sharingService.getSession(id), [id], { refreshOn: ['sessions', 'allocations', 'usage', 'costReports'] });
  const crops = useAsync(() => (role === 'farmer' ? cropProfileService.getMyCropProfiles() : Promise.resolve([])), [role]);

  const run = async (fn, success) => {
    setBusy(true);
    try {
      await fn();
      toast.success(success);
      setDialog(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const isOwner = role === 'owner' && s?.ownerId === user.id;
  const canManage = isOwner || s?.isCreator;

  const openUsage = () => {
    const fromAllocation = Object.fromEntries((s.allocation?.entries ?? []).map((e) => [e.farmerId, e.allocatedHours]));
    setForm({ entries: s.participants.map((p) => ({ farmerId: p.farmerId, name: p.name, hours: fromAllocation[p.farmerId] ?? p.requestedHours })) });
    setDialog('usage');
  };
  const openCost = () => {
    const usedHours = s.usage.reduce((sum, u) => sum + u.hours, 0);
    setForm({ items: s.costComponents?.length ? s.costComponents.map((c) => ({ ...c })) : [{ label: `Tubewell charges (${usedHours} h × ${formatPKR(s.pricePerHour)})`, amount: Math.round(usedHours * s.pricePerHour) }] });
    setDialog('cost');
  };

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
              <PageHeader title={s.title} description={`${s.tubewellName} · ${formatDate(s.date)}, ${formatTimeRange(s.startTime, s.endTime)} (${formatHours(s.totalHours)})`} actions={<Badge value={s.status} dot />} />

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
                  {isOwner && s.status === 'Pending approval' && (
                    <>
                      <Button icon={Check} loading={busy} onClick={() => run(() => sharingService.approveSession(id), 'Session approved – other farmers can now join.')}>
                        Approve
                      </Button>
                      <Button variant="secondary" icon={X} onClick={() => (setForm({ note: '' }), setDialog('decline'))}>
                        Decline
                      </Button>
                    </>
                  )}
                  {role === 'farmer' && s.status === 'Open' && !s.isParticipant && (
                    <Button icon={LogIn} disabled={s.isFull} onClick={() => (setForm({ requestedHours: Math.min(1, s.totalHours), cropProfileId: '' }), setDialog('join'))}>
                      {s.isFull ? 'Session full' : 'Join session'}
                    </Button>
                  )}
                  {canManage && ['Open', 'Allocated'].includes(s.status) && (
                    <Button variant={s.allocation ? 'secondary' : 'primary'} icon={ListOrdered} loading={busy} onClick={() => run(() => sharingService.runFairTurn(id), 'FairTurn schedule generated (demo allocation).')}>
                      {s.allocation ? 'Re-run FairTurn' : 'Run FairTurn'}
                    </Button>
                  )}
                  {isOwner && ['Open', 'Allocated'].includes(s.status) && (
                    <Button variant="secondary" icon={ClipboardCheck} onClick={openUsage}>
                      Record usage & complete
                    </Button>
                  )}
                  {isOwner && s.status === 'Completed' && (
                    <Button icon={Receipt} onClick={openCost}>
                      {s.costReport ? 'Regenerate FairCost report' : 'Generate FairCost report'}
                    </Button>
                  )}
                  {role === 'farmer' && s.isParticipant && !s.isCreator && s.status === 'Open' && (
                    <Button variant="ghost" icon={LogOut} onClick={() => setDialog('leave')}>
                      Leave session
                    </Button>
                  )}
                  {canManage && ['Pending approval', 'Open', 'Allocated'].includes(s.status) && (
                    <Button variant="ghost" icon={X} onClick={() => setDialog('cancel')}>
                      Cancel session
                    </Button>
                  )}
                  {s.status === 'Pending approval' && !isOwner && <p className="text-sm muted">Waiting for {s.ownerName} to approve this session.</p>}
                  {['Declined', 'Cancelled'].includes(s.status) && <p className="text-sm muted">This session is {s.status.toLowerCase()}.{s.ownerNote ? ` Note: ${s.ownerNote}` : ''}</p>}
                </div>
              </Card>

              <div className="grid grid-main-side">
                <div className="stack">
                  <Card title="FairTurn schedule" icon={ListOrdered}>
                    {s.allocation ? <AllocationView allocation={s.allocation} highlightId={user.id} /> : <EmptyState icon={ListOrdered} title="No schedule yet" message={canManage ? 'Run FairTurn when everyone has joined.' : 'The owner or session creator runs FairTurn once everyone has joined.'} />}
                  </Card>
                  {s.costReport && (
                    <Card title="FairCost report" icon={Receipt}>
                      <FairCostReport report={s.costReport} highlightId={user.id} />
                    </Card>
                  )}
                </div>

                <div className="stack">
                  <Card title="Participants" icon={Users} subtitle={`${s.participants.length}/${s.maxParticipants} farmers · ${formatHours(requested)} requested of ${formatHours(s.totalHours)}`}>
                    <ul className="list-plain">
                      {s.participants.map((p) => (
                        <li key={p.farmerId}>
                          <span className="list-plain__main">
                            <span className="fw-600">
                              {p.name}
                              {p.farmerId === user.id ? ' (you)' : ''}
                            </span>
                            <span className="text-xs muted" style={{ display: 'block' }}>
                              {[p.cropType && `${p.cropType} (${p.growthStage})`, p.areaAcres && `${p.areaAcres} ac`].filter(Boolean).join(' · ') || 'No crop profile'}
                            </span>
                          </span>
                          <span className="text-sm fw-600">{formatHours(p.requestedHours)}</span>
                        </li>
                      ))}
                    </ul>
                    {requested > s.totalHours && <p className="form-hint-warning">Requests exceed the window – FairTurn will scale everyone down proportionally.</p>}
                  </Card>
                  {s.usage.length > 0 && (
                    <Card title="Recorded usage" icon={ClipboardCheck}>
                      <ul className="equipment-list">
                        {s.usage.map((u) => (
                          <li key={u.id}>
                            <span>{u.farmerName}</span>
                            <span className="fw-600">{formatHours(u.hours)}</span>
                          </li>
                        ))}
                      </ul>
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
                  <Button icon={LogIn} loading={busy} onClick={() => run(() => sharingService.joinSession(id, { requestedHours: Number(form.requestedHours), cropProfileId: form.cropProfileId || null }), 'You joined the session.')}>
                    Join
                  </Button>
                }
              >
                <div className="stack">
                  <FormField label="Hours you need" required hint={`Window: ${formatHours(s.totalHours)}; already requested: ${formatHours(requested)}`}>
                    {(p) => <input {...p} className="input" type="number" min="0.25" step="0.25" max={s.totalHours} value={form.requestedHours ?? ''} onChange={(e) => setForm((f) => ({ ...f, requestedHours: e.target.value }))} />}
                  </FormField>
                  <FormField label="Crop profile" hint="FairTurn uses the crop stage for priority">
                    {(p) => <SelectInput {...p} value={form.cropProfileId ?? ''} onChange={(e) => setForm((f) => ({ ...f, cropProfileId: e.target.value }))} options={(crops.data ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.growthStage})` }))} placeholder="None" />}
                  </FormField>
                </div>
              </Modal>

              <Modal
                open={dialog === 'usage'}
                onClose={() => setDialog(null)}
                title="Record actual usage"
                description="Hours each farmer actually used. This completes the session."
                footer={
                  <Button icon={ClipboardCheck} loading={busy} onClick={() => run(() => sharingService.recordSessionUsage(id, { entries: form.entries.map((e) => ({ farmerId: e.farmerId, hours: Number(e.hours) })) }), 'Usage recorded – session completed.')}>
                    Save & complete
                  </Button>
                }
              >
                <div className="stack">
                  {(form.entries ?? []).map((e, i) => (
                    <FormField key={e.farmerId} label={e.name}>
                      {(p) => <input {...p} className="input" type="number" min="0" step="0.25" value={e.hours} onChange={(ev) => setForm((f) => ({ ...f, entries: f.entries.map((x, j) => (j === i ? { ...x, hours: ev.target.value } : x)) }))} />}
                    </FormField>
                  ))}
                  <p className="text-xs muted">
                    Total: {formatHours((form.entries ?? []).reduce((sum, e) => sum + (Number(e.hours) || 0), 0))} of {formatHours(s.totalHours)}
                  </p>
                </div>
              </Modal>

              <Modal
                open={dialog === 'cost'}
                onClose={() => setDialog(null)}
                title="Generate FairCost report"
                description="Enter the session's costs. Each farmer pays in proportion to recorded hours. (Demo calculation.)"
                footer={
                  <Button icon={Receipt} loading={busy} onClick={() => run(() => costService.generateCostReport(id, { components: form.items.map((c) => ({ label: c.label, amount: Number(c.amount) })) }), 'FairCost report generated (demo data).')}>
                    Generate report
                  </Button>
                }
              >
                {form.items && <CostItemsEditor items={form.items} onChange={(items) => setForm((f) => ({ ...f, items }))} />}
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
