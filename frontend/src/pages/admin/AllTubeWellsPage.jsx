import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Droplets, Map, Pencil, Plus, Power, PowerOff, ToggleRight, UserCheck } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, FilterChips, IconButton, LoadingBlock, Modal, PageHeader, SearchInput, SelectInput, errorMessage } from '../../components/ui';
import { TubeWellFormModal } from '../../components/tubewells/TubeWellFormModal';
import { AvailabilityEditor } from '../../components/tubewells/AvailabilityEditor';
import { AssignOwnerModal } from '../../components/admin/AssignOwnerModal';
import { tubeWellService } from '../../api/tubeWellService';
import { ownerService } from '../../api/ownerService';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { TUBEWELL_AVAILABILITY } from '../../utils/constants';
import { formatPKR, formatTime, tv } from '../../utils/format';
import '../../components/tubewells/tubewells.css';

/** Admin: every tube well (active and inactive) with full management actions. */
export default function AllTubeWellsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const wells = useAsync(() => tubeWellService.listAll(), [], { refreshOn: ['tube-wells'] });
  const owners = useAsync(() => ownerService.list(), [], { refreshOn: ['users'] });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [availability, setAvailability] = useState('');
  const [form, setForm] = useState({ open: false, tubeWell: null });
  const [assigning, setAssigning] = useState(null);
  const [availabilityWell, setAvailabilityWell] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [busy, setBusy] = useState(false);

  const all = wells.data ?? [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all
      .filter((w) => !status || (status === 'active' ? w.isActive : status === 'inactive' ? !w.isActive : w.ownershipStatus === status))
      .filter((w) => !availability || w.availability === availability)
      .filter((w) => !q || `${w.id} ${w.name} ${w.ownerName} ${w.ownerPhone} ${w.address}`.toLowerCase().includes(q));
  }, [all, search, status, availability]);

  const count = (s) => all.filter((w) => !s || (s === 'active' ? w.isActive : s === 'inactive' ? !w.isActive : w.ownershipStatus === s)).length;
  const activeOwners = (owners.data ?? []).filter((o) => o.status === 'active');
  const liveAvailabilityWell = all.find((w) => w.id === availabilityWell?.id) ?? null;

  const toggleActive = async () => {
    setBusy(true);
    try {
      await tubeWellService.setActive(toggling.id, !toggling.isActive);
      toast.success(t(toggling.isActive ? 'admin.wellDeactivated' : 'admin.wellActivated', { id: toggling.id }));
      setToggling(null);
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={t('nav.allTubeWells')}
        description={t('admin.allWellsDescription')}
        actions={
          <>
            <Link to="/admin/map" className="btn btn--secondary btn--md">
              <Map size={16} aria-hidden="true" /> {t('nav.mapOverview')}
            </Link>
            <Button icon={Plus} onClick={() => setForm({ open: true, tubeWell: null })}>
              {t('tubeWell.registerForOwner')}
            </Button>
          </>
        }
      />

      <Card icon={Droplets} title={t('admin.wellsCount', { count: all.length })}>
        <div className="toolbar">
          <SearchInput className="toolbar__search" value={search} onChange={setSearch} placeholder={t('admin.searchWells')} label={t('admin.searchWells')} />
          <SelectInput aria-label={t('tubeWell.availability')} value={availability} onChange={(e) => setAvailability(e.target.value)} options={TUBEWELL_AVAILABILITY} translate={tv} placeholder={t('admin.anyAvailability')} />
        </div>
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <FilterChips
            label={t('common.status')}
            value={status}
            onChange={setStatus}
            options={[
              { value: '', label: t('common.all'), count: count('') },
              { value: 'active', label: t('admin.activeFilter'), count: count('active') },
              { value: 'inactive', label: t('admin.inactiveFilter'), count: count('inactive') },
              { value: 'pending_verification', label: t('tubeWell.ownershipPending'), count: count('pending_verification') },
            ]}
          />
        </div>
        <DataState loading={wells.loading} error={wells.error} onRetry={wells.reload} isEmpty={!filtered.length} skeleton={<LoadingBlock rows={6} />} empty={<EmptyState title={t('admin.noWells')} message={t('common.noMatchText')} />}>
          {() => (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('requests.tubeWell')}</th>
                    <th>{t('tubeWell.owner')}</th>
                    <th>{t('tubeWell.availability')}</th>
                    <th>{t('map.hours')}</th>
                    <th className="num">{t('tubeWell.rate')}</th>
                    <th>{t('admin.coordinates')}</th>
                    <th>{t('common.status')}</th>
                    <th className="num">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((w) => (
                    <tr key={w.id}>
                      <td>
                        <span className="fw-600">{w.name}</span>
                        <br />
                        <span className="text-xs muted ltr">{w.id}</span>
                      </td>
                      <td>
                        {w.ownerName}
                        <br />
                        {w.ownershipStatus === 'verified' ? (
                          <span className="text-xs muted">{t('tubeWell.verified')}</span>
                        ) : (
                          <Badge value="pending_verification">{t('tubeWell.ownershipPending')}</Badge>
                        )}
                      </td>
                      <td>
                        <Badge value={w.availability} />
                        <br />
                        <span className="text-xs muted">{tv(w.operationalStatus)}</span>
                      </td>
                      <td className="text-sm">
                        {formatTime(w.operatingHours.open)} – {formatTime(w.operatingHours.close)}
                      </td>
                      <td className="num">{w.pricePerHour ? formatPKR(w.pricePerHour) : '—'}</td>
                      <td className="text-xs muted ltr">
                        {w.lat.toFixed(4)}, {w.lng.toFixed(4)}
                      </td>
                      <td>
                        <Badge value={w.isActive ? 'active' : 'inactive'}>{w.isActive ? t('admin.activeFilter') : t('admin.inactiveFilter')}</Badge>
                      </td>
                      <td className="num">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 2 }}>
                          <IconButton icon={ToggleRight} label={t('admin.changeAvailability')} onClick={() => setAvailabilityWell(w)} />
                          <IconButton icon={Pencil} label={t('admin.editDetails')} onClick={() => setForm({ open: true, tubeWell: w })} />
                          <IconButton icon={UserCheck} label={t('admin.assignOwnerShort')} onClick={() => setAssigning(w)} />
                          <IconButton
                            icon={w.isActive ? PowerOff : Power}
                            label={w.isActive ? t('admin.deactivate') : t('admin.activate')}
                            className={w.isActive ? 'icon-btn--danger' : ''}
                            onClick={() => setToggling(w)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DataState>
      </Card>

      <TubeWellFormModal open={form.open} tubeWell={form.tubeWell} owners={activeOwners} onClose={() => setForm({ open: false, tubeWell: null })} />
      {assigning && <AssignOwnerModal tubeWell={assigning} owners={activeOwners} onClose={() => setAssigning(null)} />}
      <Modal open={Boolean(liveAvailabilityWell)} onClose={() => setAvailabilityWell(null)} size="lg" title={t('admin.changeAvailability')} description={liveAvailabilityWell ? t('admin.actingFor', { owner: liveAvailabilityWell.ownerName }) : ''}>
        {liveAvailabilityWell && <AvailabilityEditor tubeWell={liveAvailabilityWell} />}
      </Modal>
      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.isActive ? t('admin.deactivateWellTitle') : t('admin.activateWellTitle')}
        message={toggling ? t(toggling.isActive ? 'admin.deactivateWellMessage' : 'admin.activateWellMessage', { id: toggling.id, name: toggling.name }) : ''}
        confirmLabel={toggling?.isActive ? t('admin.deactivate') : t('admin.activate')}
        confirmVariant={toggling?.isActive ? 'danger' : 'primary'}
        onConfirm={toggleActive}
        onCancel={() => setToggling(null)}
        loading={busy}
      />
    </div>
  );
}
