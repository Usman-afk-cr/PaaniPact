import { useMemo, useState } from 'react';
import { Check, Droplets, Gauge, Plus, Timer, Trash } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, FormField, MockDataNotice, Modal, PageHeader, SelectInput, StatCard, errorMessage } from '../../components/ui';
import { UsageChart } from '../../components/charts/UsageChart';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { usageService } from '../../services/usageService';
import { bookingService } from '../../services/bookingService';
import { formatDate, formatHours, formatLiters, formatTimeRange } from '../../utils/format';

/**
 * Water usage records. Owners record (confirmed) usage and confirm farmer reports;
 * farmers see their usage and can self-report hours for their bookings.
 */
export default function UsagePage() {
  const { user, role } = useAuth();
  const toast = useToast();
  const isOwner = role === 'owner';
  const [dialog, setDialog] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () => Promise.all([usageService.getUsage(), isOwner ? bookingService.getOwnerBookings() : bookingService.getMyBookings()]).then(([usage, bookings]) => ({ usage, bookings })),
    [user.id],
    { refreshOn: ['usage', 'bookings'] },
  );

  const recordable = useMemo(() => (data?.bookings ?? []).filter((b) => ['Accepted', 'Completed'].includes(b.status) && !data.usage.some((u) => u.refId === b.id && u.source === 'booking')), [data]);
  const totals = useMemo(() => {
    const list = data?.usage ?? [];
    return { hours: list.reduce((s, u) => s + u.hours, 0), litres: list.reduce((s, u) => s + u.litres, 0), unconfirmed: list.filter((u) => !u.confirmed).length };
  }, [data]);

  const record = async () => {
    setBusy(true);
    try {
      await usageService.recordUsage({ bookingId: dialog.bookingId, hours: Number(dialog.hours), note: dialog.note });
      toast.success(isOwner ? 'Usage recorded.' : 'Usage reported – the owner will confirm it.');
      setDialog(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (u) => {
    try {
      await usageService.confirmUsage(u.id);
      toast.success('Usage confirmed.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await usageService.deleteUsage(toDelete.id);
      toast.success('Record deleted.');
      setToDelete(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const chosenBooking = dialog && recordable.find((b) => b.id === dialog.bookingId);

  return (
    <div className="page">
      <PageHeader
        title="Water Usage"
        description={isOwner ? 'Record the hours each farmer actually used. Confirmed records feed FairCost reports.' : 'Hours of water you used, as recorded by owners or reported by you.'}
        actions={
          <>
            <MockDataNotice />
            <Button icon={Plus} onClick={() => setDialog({ bookingId: recordable[0]?.id ?? '', hours: recordable[0]?.hours ?? '', note: '' })} disabled={!recordable.length}>
              {isOwner ? 'Record usage' : 'Report usage'}
            </Button>
          </>
        }
      />
      <DataState loading={loading} error={error} onRetry={reload}>
        {() => (
          <>
            <div className="grid grid-3">
              <StatCard icon={Timer} label="Total hours" value={formatHours(totals.hours)} tone="green" />
              <StatCard icon={Droplets} label="Water volume" value={formatLiters(totals.litres)} hint="hours × flow rate" tone="blue" />
              <StatCard icon={Gauge} label="Awaiting confirmation" value={totals.unconfirmed} hint="Self-reported by farmers" tone="yellow" />
            </div>
            {data.usage.length === 0 ? (
              <Card>
                <EmptyState icon={Gauge} title="No usage recorded yet" message="Usage is recorded when a booking or sharing session is completed." />
              </Card>
            ) : (
              <>
                <Card title="Hours per day">
                  <UsageChart records={data.usage} />
                </Card>
                <Card title="Records">
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>{isOwner ? 'Farmer' : 'Tubewell'}</th>
                          {isOwner && <th>Tubewell</th>}
                          <th>Source</th>
                          <th className="num">Hours</th>
                          <th className="num">Litres</th>
                          <th>Status</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {data.usage.map((u) => (
                          <tr key={u.id}>
                            <td>{formatDate(u.date)}</td>
                            <td className="fw-600">{isOwner ? u.farmerName : u.tubewellName}</td>
                            {isOwner && <td>{u.tubewellName}</td>}
                            <td className="text-sm">
                              {u.source === 'session' ? 'Sharing' : 'Booking'} {u.refId}
                            </td>
                            <td className="num">{formatHours(u.hours)}</td>
                            <td className="num">{formatLiters(u.litres)}</td>
                            <td>
                              <Badge value={u.confirmed ? 'confirmed' : 'unconfirmed'} />
                            </td>
                            <td>
                              <div className="row" style={{ justifyContent: 'flex-end' }}>
                                {isOwner && !u.confirmed && (
                                  <Button variant="secondary" size="sm" icon={Check} onClick={() => confirm(u)}>
                                    Confirm
                                  </Button>
                                )}
                                {(isOwner || (!u.confirmed && u.recordedBy?.id === user.id)) && <Button variant="ghost" size="sm" icon={Trash} aria-label="Delete record" onClick={() => setToDelete(u)} />}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            )}
          </>
        )}
      </DataState>

      <Modal
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        title={isOwner ? 'Record usage' : 'Report usage'}
        description={isOwner ? 'Recorded by the owner = confirmed.' : 'Self-reported usage stays unconfirmed until the owner confirms it.'}
        size="sm"
        footer={
          <Button icon={Check} loading={busy} onClick={record} disabled={!dialog?.bookingId}>
            Save
          </Button>
        }
      >
        {dialog && (
          <div className="stack">
            <FormField label="Booking">
              {(p) => (
                <SelectInput
                  {...p}
                  value={dialog.bookingId}
                  onChange={(e) => setDialog((d) => ({ ...d, bookingId: e.target.value, hours: recordable.find((b) => b.id === e.target.value)?.hours ?? d.hours }))}
                  options={recordable.map((b) => ({ value: b.id, label: `${b.id} · ${isOwner ? b.farmerName : b.tubewellName} · ${formatDate(b.date)}` }))}
                />
              )}
            </FormField>
            {chosenBooking && <p className="text-xs muted">Booked {formatTimeRange(chosenBooking.startTime, chosenBooking.endTime)} ({formatHours(chosenBooking.hours)})</p>}
            <FormField label="Hours used" required>
              {(p) => <input {...p} className="input" type="number" min="0.25" step="0.25" value={dialog.hours} onChange={(e) => setDialog((d) => ({ ...d, hours: e.target.value }))} />}
            </FormField>
            <FormField label="Note">{(p) => <input {...p} className="input" value={dialog.note} onChange={(e) => setDialog((d) => ({ ...d, note: e.target.value }))} />}</FormField>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(toDelete)} title="Delete usage record?" message="FairCost reports already generated are not changed." onConfirm={remove} onCancel={() => setToDelete(null)} loading={busy} />
    </div>
  );
}
