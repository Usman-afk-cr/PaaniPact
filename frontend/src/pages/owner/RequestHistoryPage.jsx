import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { History } from 'lucide-react';
import { Card, DataState, LoadingBlock, Modal, PageHeader } from '../../components/ui';
import { RequestsTable } from '../../components/requests/RequestsTable';
import { RequestDetails } from '../../components/requests/RequestDetails';
import { requestService } from '../../api/requestService';
import { tubeWellService } from '../../api/tubeWellService';
import { useAsync } from '../../hooks/useAsync';
import '../../components/requests/requests.css';

/** Owner: every request ever made for their tube wells, with search and filters. */
export default function RequestHistoryPage() {
  const { t } = useTranslation();
  const requests = useAsync(() => requestService.listIncoming(), [], { refreshOn: ['requests'] });
  const wells = useAsync(() => tubeWellService.listMine(), []);
  const [selectedId, setSelectedId] = useState(null);
  const selected = (requests.data ?? []).find((r) => r.id === selectedId) ?? null;

  return (
    <div className="page">
      <PageHeader title={t('nav.requestHistory')} description={t('owner.historyDescription')} />
      <Card icon={History} title={t('owner.allRequests')}>
        <DataState loading={requests.loading} error={requests.error} onRetry={requests.reload} skeleton={<LoadingBlock rows={6} />}>
          {() => <RequestsTable requests={requests.data} onSelect={(r) => setSelectedId(r.id)} columns={['farmer', 'tubeWell']} tubeWells={wells.data ?? []} />}
        </DataState>
      </Card>
      <Modal open={Boolean(selected)} onClose={() => setSelectedId(null)} title={t('requests.detailsTitle')} size="lg">
        {selected && <RequestDetails request={selected} viewer="owner" onChanged={requests.reload} />}
      </Modal>
    </div>
  );
}
