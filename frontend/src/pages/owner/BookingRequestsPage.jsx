import { useState } from 'react';
import { Check, CircleCheck, Inbox, X } from 'lucide-react';
import { Button, Card, DataState, EmptyState, FilterChips, FormField, MockDataNotice, Modal, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { BookingCard } from '../../components/domain/BookingCard';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { bookingService } from '../../services/bookingService';
import { BOOKING_STATUSES } from '../../utils/constants';
import { formatDate, formatTimeRange } from '../../utils/format';

const ACTION_TEXT = {
  accept: { title: 'Accept booking', button: 'Accept', variant: 'primary', icon: Check },
  reject: { title: 'Reject booking', button: 'Reject', variant: 'danger', icon: X },
  complete: { title: 'Mark as completed', button: 'Save usage', variant: 'primary', icon: CircleCheck },
};

/** Owner reviews farmers' requests: accept (auto-rejects same-slot requests), reject, complete. */
export default function BookingRequestsPage() {
  const toast = useToast();
  const [status, setStatus] = useState('Pending');
  const [tubewellId, setTubewellId] = useState('');
  const [dialog, setDialog] = useState(null); // { action, booking, note, hours }
  const [busy, setBusy] = useState(false);
  const { data: bookings, loading, error, reload } = useAsync(() => bookingService.getOwnerBookings(), [], { refreshOn: ['bookings'] });

  const wells = [...new Map((bookings ?? []).map((b) => [b.tubewellId, b.tubewellName])).entries()];
  const inWell = (bookings ?? []).filter((b) => !tubewellId || b.tubewellId === tubewellId);
  const shown = inWell.filter((b) => !status || b.status === status);

  const open = (action, booking) => setDialog({ action, booking, note: '', hours: booking.hours });

  const confirm = async () => {
    const { action, booking, note, hours } = dialog;
    setBusy(true);
    try {
      if (action === 'accept') {
        const result = await bookingService.acceptBooking(booking.id, { note });
        const autoRejected = result?.autoRejected ?? [];
        toast.success(`Booking ${booking.id} accepted.${autoRejected.length ? ` ${autoRejected.length} conflicting request(s) rejected automatically.` : ''}`);
      } else if (action === 'reject') {
        await bookingService.rejectBooking(booking.id, { note });
        toast.success(`Booking ${booking.id} rejected.`);
      } else {
        await bookingService.completeBooking(booking.id, { hoursUsed: hours, note });
        toast.success(`Booking ${booking.id} completed â€“ ${hours} h recorded as water usage.`);
      }
      setDialog(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const meta = dialog ? ACTION_TEXT[dialog.action] : null;

  return (
    <div className="page">
      <PageHeader title="Booking Requests" description="Accept one farmer per slot. Other pending requests for the same slot are rejected automatically." actions={<MockDataNotice />} />
      <Card>
        <div className="toolbar">
          <FilterChips
            label="Filter by status"
            value={status}
            onChange={setStatus}
            options={[...BOOKING_STATUSES.map((s) => ({ value: s, label: s, count: inWell.filter((b) => b.status === s).length })), { value: '', label: 'All', count: inWell.length }]}
          />
          {wells.length > 1 && <SelectInput aria-label="Tubewell" value={tubewellId} onChange={(e) => setTubewellId(e.target.value)} options={wells.map(([value, label]) => ({ value, label }))} placeholder="All tubewells" />}
        </div>
      </Card>
      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={shown.length === 0}
        empty={
          <Card>
            <EmptyState icon={Inbox} title={status ? `No ${status.toLowerCase()} requests` : 'No requests yet'} message="When farmers request your published slots, they appear here." />
          </Card>
        }
      >
        {() => (
          <div className="card-list">
            {shown.map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                perspective="owner"
                actions={
                  b.status === 'Pending' ? (
                    <>
                      <Button variant="secondary" size="sm" icon={X} onClick={() => open('reject', b)}>
                        Reject
                      </Button>
                      <Button size="sm" icon={Check} onClick={() => open('accept', b)}>
                        Accept
                      </Button>
                    </>
                  ) : b.status === 'Accepted' ? (
                    <Button variant="secondary" size="sm" icon={CircleCheck} onClick={() => open('complete', b)}>
                      Mark completed
                    </Button>
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </DataState>

      <Modal
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        title={meta?.title}
        description={dialog ? `${dialog.booking.farmerName} Â· ${dialog.booking.tubewellName} Â· ${formatDate(dialog.booking.date)}, ${formatTimeRange(dialog.booking.startTime, dialog.booking.endTime)}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)} disabled={busy}>
              Cancel
            </Button>
            {meta && (
              <Button variant={meta.variant} icon={meta.icon} loading={busy} onClick={confirm}>
                {meta.button}
              </Button>
            )}
          </>
        }
      >
        {dialog && (
          <div className="stack">
            {dialog.action === 'accept' && dialog.booking.conflicts > 0 && <p className="form-hint-warning">{dialog.booking.conflicts} other pending request(s) for this slot will be rejected automatically and those farmers notified.</p>}
            {dialog.action === 'complete' && (
              <FormField label="Hours actually used" required hint={`Booked: ${dialog.booking.hours} h`}>
                {(p) => <input {...p} className="input" type="number" min="0.25" step="0.25" value={dialog.hours} onChange={(e) => setDialog((d) => ({ ...d, hours: e.target.value }))} />}
              </FormField>
            )}
            <FormField label={dialog.action === 'reject' ? 'Reason (shown to the farmer)' : 'Note (optional)'}>
              {(p) => <textarea {...p} className="input" rows={2} maxLength={200} value={dialog.note} onChange={(e) => setDialog((d) => ({ ...d, note: e.target.value }))} />}
            </FormField>
          </div>
        )}
      </Modal>
    </div>
  );
}

