import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardList, ShieldAlert } from 'lucide-react';
import { Card, DataState, LoadingBlock, Modal, PageHeader } from '../../components/ui';
import { RequestsTable } from '../../components/requests/RequestsTable';
import { RequestDetails } from '../../components/requests/RequestDetails';
import { requestService } from '../../api/requestService';
import { tubeWellService } from '../../api/tubeWellService';
import { useAsync } from '../../hooks/useAsync';
import '../../components/requests/requests.css';

/** Admin: every request on the platform; open one to intervene (logged as "on behalf of"). */
export default function AdminRequestsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const requests = useAsync(() => requestService.listAll(), [], { refreshOn: ['requests'] });
  const wells = useAsync(() => tubeWellService.listAll(), []);
  const selected = (requests.data ?? []).find((r) => r.id === searchParams.get('id')) ?? null;

  return (
    <div className="page">
      <PageHeader title={t('nav.serviceRequests')} description={t('admin.requestsDescription')} />
      <p className="info-note">
        <ShieldAlert size={16} aria-hidden="true" /> {t('admin.interventionNote')}
      </p>
      <Card icon={ClipboardList} title={t('admin.allRequests', { count: requests.data?.length ?? 0 })}>
        <DataState loading={requests.loading} error={requests.error} onRetry={requests.reload} skeleton={<LoadingBlock rows={8} />}>
          {() => <RequestsTable requests={requests.data} onSelect={(r) => setSearchParams({ id: r.id })} columns={['farmer', 'tubeWell', 'owner']} tubeWells={wells.data ?? []} />}
        </DataState>
      </Card>
      <Modal open={Boolean(selected)} onClose={() => setSearchParams({})} title={t('requests.detailsTitle')} size="lg">
        {selected && <RequestDetails request={selected} viewer="admin" onChanged={requests.reload} />}
      </Modal>
    </div>
  );
}
