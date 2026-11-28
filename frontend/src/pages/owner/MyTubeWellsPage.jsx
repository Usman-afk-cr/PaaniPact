import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Droplets, Eye, EyeOff, Pencil, Plus, Trash } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, MockDataNotice, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { TubewellCard } from '../../components/domain/TubewellCard';
import { TubewellMap } from '../../components/map/TubewellMap';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { tubewellService } from '../../services/tubewellService';
import { TUBEWELL_STATUSES } from '../../utils/constants';

/** Owner's tubewells: quick status change, listing on/off, edit, delete. */
export default function MyTubewellsPage() {
  const toast = useToast();
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data: tubewells, loading, error, reload } = useAsync(() => tubewellService.getMyTubewells(), [], { refreshOn: ['tubewells', 'bookings', 'slots'] });

  const update = async (t, changes, message) => {
    try {
      await tubewellService.updateTubewell(t.id, changes);
      toast.success(message);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await tubewellService.deleteTubewell(toDelete.id);
      toast.success(`${toDelete.name} deleted.`);
      setToDelete(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="My Tubewells"
        description="Registered tubewells appear on the farmers' map while they are listed."
        actions={
          <>
            <MockDataNotice />
            <Link to="/owner/tubewells/new" className="btn btn--primary btn--md">
              <Plus size={16} aria-hidden="true" /> Register tubewell
            </Link>
          </>
        }
      />
      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={tubewells?.length === 0}
        empty={
          <Card>
            <EmptyState icon={Droplets} title="No tubewells registered" message="Register your first tubewell with its location, price and flow rate." action={<Link to="/owner/tubewells/new" className="btn btn--primary btn--md">Register tubewell</Link>} />
          </Card>
        }
      >
        {() => (
          <>
            <Card>
              <TubewellMap tubewells={tubewells} height={280} />
            </Card>
            <div className="card-grid">
              {tubewells.map((t) => (
                <TubewellCard
                  key={t.id}
                  tubewell={t}
                  actions={
                    <>
                      <div className="row wrap" style={{ width: '100%' }}>
                        <SelectInput aria-label={`Status of ${t.name}`} value={t.status} onChange={(e) => update(t, { status: e.target.value }, `${t.name} is now ${e.target.value.toLowerCase()}.`)} options={TUBEWELL_STATUSES} />
                        {t.pendingRequests > 0 && <Badge variant="yellow">{t.pendingRequests} pending</Badge>}
                        {!t.isListed && <Badge variant="neutral">Hidden from farmers</Badge>}
                      </div>
                      <Link to={`/owner/tubewells/${t.id}/edit`} className="btn btn--secondary btn--sm">
                        <Pencil size={14} aria-hidden="true" /> Edit
                      </Link>
                      <Link to={`/owner/availability?tubewell=${t.id}`} className="btn btn--secondary btn--sm">
                        <CalendarClock size={14} aria-hidden="true" /> Slots
                      </Link>
                      <Button variant="ghost" size="sm" icon={t.isListed ? EyeOff : Eye} onClick={() => update(t, { isListed: !t.isListed }, t.isListed ? `${t.name} hidden from farmers.` : `${t.name} is listed again.`)}>
                        {t.isListed ? 'Hide' : 'List'}
                      </Button>
                      <Button variant="ghost" size="sm" icon={Trash} onClick={() => setToDelete(t)}>
                        Delete
                      </Button>
                    </>
                  }
                />
              ))}
            </div>
          </>
        )}
      </DataState>
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete tubewell?"
        message={toDelete ? `${toDelete.name} and its unused slots will be removed. Tubewells with open bookings cannot be deleted.` : ''}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
        loading={busy}
      />
    </div>
  );
}
