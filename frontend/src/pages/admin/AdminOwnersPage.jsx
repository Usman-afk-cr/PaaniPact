import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserCog } from 'lucide-react';
import { Card, DataState, LoadingBlock, PageHeader } from '../../components/ui';
import { UsersTable } from '../../components/admin/UsersTable';
import { UserProfileModal } from '../../components/admin/UserProfileModal';
import { ownerService } from '../../api/ownerService';
import { requestService } from '../../api/requestService';
import { tubeWellService } from '../../api/tubeWellService';
import { useAsync } from '../../hooks/useAsync';
import '../../components/requests/requests.css';
import '../../components/tubewells/tubewells.css';

/** Admin: all tube well owners – search, view, edit, activate/deactivate, see their wells. */
export default function AdminOwnersPage() {
  const { t } = useTranslation();
  const owners = useAsync(() => ownerService.list(), [], { refreshOn: ['users', 'tube-wells', 'requests'] });
  const requests = useAsync(() => requestService.listAll(), [], { refreshOn: ['requests'] });
  const wells = useAsync(() => tubeWellService.listAll(), [], { refreshOn: ['tube-wells'] });
  const [selectedId, setSelectedId] = useState(null);
  const selected = (owners.data ?? []).find((o) => o.id === selectedId) ?? null;

  return (
    <div className="page">
      <PageHeader title={t('nav.owners')} description={t('admin.ownersDescription')} />
      <Card icon={UserCog} title={t('admin.registeredOwners', { count: owners.data?.length ?? 0 })}>
        <DataState loading={owners.loading} error={owners.error} onRetry={owners.reload} skeleton={<LoadingBlock rows={6} />}>
          {() => <UsersTable users={owners.data} role="owner" onSelect={(u) => setSelectedId(u.id)} />}
        </DataState>
      </Card>
      {selected && (
        <UserProfileModal user={selected} service={ownerService} requests={requests.data ?? []} tubeWells={wells.data ?? []} onClose={() => setSelectedId(null)} onChanged={owners.reload} />
      )}
    </div>
  );
}
