import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Droplets, Hourglass, Inbox, Pencil, Plus, ShieldAlert, UserCheck, Wrench } from 'lucide-react';
import { Badge, Button, Card, DataState, EmptyState, LoadingBlock, Modal, PageHeader, SelectInput } from '../../components/ui';
import { TubeWellFormModal } from '../../components/tubewells/TubeWellFormModal';
import { AvailabilityEditor } from '../../components/tubewells/AvailabilityEditor';
import { AssignOwnerModal } from '../../components/admin/AssignOwnerModal';
import { RequestsTable } from '../../components/requests/RequestsTable';
import { RequestDetails } from '../../components/requests/RequestDetails';
import { tubeWellService } from '../../api/tubeWellService';
import { ownerService } from '../../api/ownerService';
import { requestService } from '../../api/requestService';
import { useAsync } from '../../hooks/useAsync';
import { formatDate } from '../../utils/format';
import '../../components/requests/requests.css';
import '../../components/tubewells/tubewells.css';

/**
 * Admin: register tube wells (also for owners who can't use the app), handle pending
 * verifications, and manage a well on an owner's behalf – every action is logged with the
 * admin's name and "on behalf of <owner>".
 */
export default function TubeWellManagementPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const wells = useAsync(() => tubeWellService.listAll(), [], { refreshOn: ['tube-wells'] });
  const owners = useAsync(() => ownerService.list(), [], { refreshOn: ['users'] });
  const requests = useAsync(() => requestService.listAll(), [], { refreshOn: ['requests'] });

  const [form, setForm] = useState({ open: false, tubeWell: null });
  const [assigning, setAssigning] = useState(null);
  const [managedId, setManagedId] = useState(searchParams.get('manage') ?? '');
  const [requestId, setRequestId] = useState(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setForm({ open: true, tubeWell: null });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const all = wells.data ?? [];
  const pending = all.filter((w) => w.ownershipStatus === 'pending_verification');
  const managed = all.find((w) => w.id === managedId) ?? null;
  const managedRequests = useMemo(() => (requests.data ?? []).filter((r) => r.tubeWellId === managedId), [requests.data, managedId]);
  const openRequest = (requests.data ?? []).find((r) => r.id === requestId) ?? null;
  const activeOwners = (owners.data ?? []).filter((o) => o.status === 'active');

  return (
    <div className="page">
      <PageHeader
        title={t('nav.tubeWellManagement')}
        description={t('admin.managementDescription')}
        actions={
          <Button icon={Plus} onClick={() => setForm({ open: true, tubeWell: null })}>
            {t('tubeWell.registerForOwner')}
          </Button>
        }
      />

      <Card title={t('admin.pendingVerificationTitle')} subtitle={t('admin.pendingVerificationHint')} icon={Hourglass}>
        <DataState
          loading={wells.loading}
          error={wells.error}
          onRetry={wells.reload}
          isEmpty={!pending.length}
          skeleton={<LoadingBlock rows={3} />}
          empty={<EmptyState icon={UserCheck} title={t('admin.noPending')} message={t('admin.noPendingText')} />}
        >
          {() => (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('requests.tubeWell')}</th>
                    <th>{t('tubeWell.owner')}</th>
                    <th>{t('admin.registeredByCol')}</th>
                    <th>{t('common.status')}</th>
                    <th className="num">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {pending.map((w) => (
                    <tr key={w.id}>
                      <td>
                        <span className="fw-600">{w.name}</span>
                        <br />
                        <span className="text-xs muted ltr">{w.id}</span>
                      </td>
                      <td>
                        {w.ownerName} <span className="text-xs muted ltr">{w.ownerPhone}</span>
                        <br />
                        <span className="text-xs muted">{w.ownerId ? t('admin.ownerHasAccount') : t('admin.ownerNoAccount')}</span>
                      </td>
                      <td>
                        {w.registeredBy?.name}
                        <br />
                        <span className="text-xs muted">{formatDate(w.registeredAt)}</span>
                      </td>
                      <td>
                        <Badge value="pending_verification">{t('tubeWell.ownershipPending')}</Badge>
                      </td>
                      <td className="num">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                          <Button size="sm" variant="secondary" icon={UserCheck} onClick={() => setAssigning(w)}>
                            {t('admin.assign')}
                          </Button>
                          <Button size="sm" variant="ghost" icon={Wrench} onClick={() => setManagedId(w.id)}>
                            {t('admin.manage')}
                          </Button>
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

      <Card title={t('admin.manageOnBehalf')} subtitle={t('admin.manageOnBehalfHint')} icon={Wrench}>
        <div className="toolbar">
          <SelectInput
            aria-label={t('admin.chooseWell')}
            value={managedId}
            onChange={(e) => setManagedId(e.target.value)}
            placeholder={t('admin.chooseWell')}
            options={all.map((w) => ({ value: w.id, label: `${w.id} · ${w.name} – ${w.ownerName}` }))}
          />
          {managed && (
            <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setForm({ open: true, tubeWell: managed })}>
              {t('admin.editDetails')}
            </Button>
          )}
        </div>
        {managed ? (
          <div className="stack">
            <p className="req-actions__admin">
              <ShieldAlert size={14} aria-hidden="true" /> {t('admin.actingFor', { owner: managed.ownerName })}
            </p>
            <AvailabilityEditor tubeWell={managed} />
            <div>
              <p className="details-subtitle">
                <Inbox size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> {t('admin.wellRequests')}
              </p>
              <RequestsTable requests={managedRequests} onSelect={(r) => setRequestId(r.id)} columns={['farmer']} />
            </div>
          </div>
        ) : (
          <EmptyState icon={Droplets} title={t('admin.noWellChosen')} message={t('admin.noWellChosenText')} />
        )}
      </Card>

      <TubeWellFormModal open={form.open} tubeWell={form.tubeWell} owners={activeOwners} onClose={() => setForm({ open: false, tubeWell: null })} />
      {assigning && <AssignOwnerModal tubeWell={assigning} owners={activeOwners} onClose={() => setAssigning(null)} />}
      <Modal open={Boolean(openRequest)} onClose={() => setRequestId(null)} title={t('requests.detailsTitle')} size="lg">
        {openRequest && <RequestDetails request={openRequest} viewer="admin" onChanged={requests.reload} />}
      </Modal>
    </div>
  );
}
