import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, MapPin, X } from 'lucide-react';
import { Button, Card, ConfirmDialog, DataState, EmptyState, FilterChips, MockDataNotice, PageHeader, errorMessage } from '../../components/ui';
import { BookingCard } from '../../components/domain/BookingCard';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { bookingService } from '../../services/bookingService';
import { BOOKING_STATUSES } from '../../utils/constants';

/** Farmer's booking requests with live status (updated when the owner responds). */
export default function MyBookingsPage() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data: bookings, loading, error, reload } = useAsync(() => bookingService.getMyBookings(), [], { refreshOn: ['bookings'] });

  const counts = Object.fromEntries(BOOKING_STATUSES.map((s) => [s, bookings?.filter((b) => b.status === s).length ?? 0]));
  const shown = bookings?.filter((b) => !status || b.status === status) ?? [];

  const cancel = async () => {
    setBusy(true);
    try {
      await bookingService.cancelBooking(toCancel.id);
      toast.success(`Booking ${toCancel.id} cancelled. The slot is free again.`);
      setToCancel(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="My Bookings"
        description="Track your slot requests. Status updates as soon as the owner responds."
        actions={
          <>
            <MockDataNotice />
            <Link to="/farmer/find" className="btn btn--primary btn--md">
              <MapPin size={16} aria-hidden="true" /> Book a new slot
            </Link>
          </>
        }
      />
      <FilterChips label="Filter by status" value={status} onChange={setStatus} options={[{ value: '', label: 'All', count: bookings?.length ?? 0 }, ...BOOKING_STATUSES.map((s) => ({ value: s, label: s, count: counts[s] }))]} />
      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={shown.length === 0}
        empty={
          <Card>
            <EmptyState icon={ClipboardList} title={status ? `No ${status.toLowerCase()} bookings` : 'No bookings yet'} message="Open a tubewell on the map and select a free slot to send a request." action={<Link to="/farmer/find" className="btn btn--primary btn--sm">Find tubewells</Link>} />
          </Card>
        }
      >
        {() => (
          <div className="card-list">
            {shown.map((b) => (
              <BookingCard
                key={b.id}
                booking={b}
                actions={
                  <>
                    <Link to={`/farmer/tubewells/${b.tubewellId}`} className="btn btn--ghost btn--sm">
                      View tubewell
                    </Link>
                    {(b.status === 'Pending' || b.status === 'Accepted') && (
                      <Button variant="secondary" size="sm" icon={X} onClick={() => setToCancel(b)}>
                        Cancel
                      </Button>
                    )}
                  </>
                }
              />
            ))}
          </div>
        )}
      </DataState>
      <ConfirmDialog open={Boolean(toCancel)} title="Cancel this booking?" message={toCancel ? `${toCancel.tubewellName} will be notified and the slot will be released.` : ''} confirmLabel="Cancel booking" onConfirm={cancel} onCancel={() => setToCancel(null)} loading={busy} />
    </div>
  );
}
