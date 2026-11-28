import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users } from 'lucide-react';
import { Card, DataState, LoadingBlock, PageHeader } from '../../components/ui';
import { UsersTable } from '../../components/admin/UsersTable';
import { UserProfileModal } from '../../components/admin/UserProfileModal';
import { farmerService } from '../../api/farmerService';
import { requestService } from '../../api/requestService';
import { useAsync } from '../../hooks/useAsync';
import '../../components/requests/requests.css';
import '../../components/tubewells/tubewells.css';

/** Admin: all registered farmers – search, view, edit, activate/deactivate. */
export default function AdminFarmersPage() {
  const { t } = useTranslation();
  const farmers = useAsync(() => farmerService.list(), [], { refreshOn: ['users', 'requests'] });
  const requests = useAsync(() => requestService.listAll(), [], { refreshOn: ['requests'] });
  const [selectedId, setSelectedId] = useState(null);
  const selected = (farmers.data ?? []).find((f) => f.id === selectedId) ?? null;

  return (
    <div className="page">
      <PageHeader title={t('nav.farmers')} description={t('admin.farmersDescription')} />
      <Card icon={Users} title={t('admin.registeredFarmers', { count: farmers.data?.length ?? 0 })}>
        <DataState loading={farmers.loading} error={farmers.error} onRetry={farmers.reload} skeleton={<LoadingBlock rows={6} />}>
          {() => <UsersTable users={farmers.data} role="farmer" onSelect={(u) => setSelectedId(u.id)} />}
        </DataState>
      </Card>
      {selected && <UserProfileModal user={selected} service={farmerService} requests={requests.data ?? []} onClose={() => setSelectedId(null)} onChanged={farmers.reload} />}
    </div>
  );
}
