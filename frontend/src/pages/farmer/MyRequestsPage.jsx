import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardList, MapPin } from 'lucide-react';
import { Badge, Card, DataState, EmptyState, FilterChips, LoadingBlock, PageHeader } from '../../components/ui';
import { RequestDetails } from '../../components/requests/RequestDetails';
import { requestService, REQUEST_STATUSES } from '../../api/requestService';
import { useAsync } from '../../hooks/useAsync';
import { dayOfMonth, formatTime, formatWeekday, tv } from '../../utils/format';
import '../../components/requests/requests.css';

/**
 * Farmer: track all tube well requests. Updates live when the owner (or an admin) responds –
 * even if they do it in another browser tab.
 */
export default function MyRequestsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: requests, loading, error, reload } = useAsync(() => requestService.listMine(), [], { refreshOn: ['requests'] });
  const [status, setStatus] = useState('');
  const selectedId = searchParams.get('id');

  const sorted = useMemo(() => [...(requests ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [requests]);
  const filtered = sorted.filter((r) => !status || r.status === status);
  const selected = sorted.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  // Select the newest request by default (keeps the URL shareable: /requests?id=REQ-1009).
  useEffect(() => {
    if (!selectedId && filtered[0]) setSearchParams({ id: filtered[0].id }, { replace: true });
  }, [selectedId, filtered, setSearchParams]);

  const count = (s) => sorted.filter((r) => !s || r.status === s).length;

  return (
    <div className="page">
      <PageHeader
        title={t('nav.myRequests')}
        description={t('requests.myDescription')}
        actions={
          <Link to="/nearby?category=tubewell" className="btn btn--primary btn--md">
            <MapPin size={16} aria-hidden="true" /> {t('requests.newRequest')}
          </Link>
        }
      />

      <FilterChips
        label={t('requests.filterStatus')}
        value={status}
        onChange={setStatus}
        options={[{ value: '', label: t('common.all'), count: count('') }, ...REQUEST_STATUSES.map((s) => ({ value: s, label: tv(s), count: count(s) }))]}
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={!sorted.length}
        skeleton={<LoadingBlock rows={5} height={50} />}
        empty={
          <Card>
            <EmptyState
              icon={ClipboardList}
              title={t('requests.emptyTitle')}
              message={t('requests.emptyText')}
              action={
                <Link to="/nearby?category=tubewell" className="btn btn--primary btn--md">
                  {t('dashboard.findTubeWell')}
                </Link>
              }
            />
          </Card>
        }
      >
        {() => (
          <div className="split">
            <Card title={t('requests.listTitle')} icon={ClipboardList}>
              {filtered.length === 0 ? (
                <p className="muted text-sm">{t('requests.noneWithStatus')}</p>
              ) : (
                <ul className="req-list">
                  {filtered.map((r) => (
                    <li key={r.id}>
                      <button type="button" className={`req-item ${selected?.id === r.id ? 'req-item--active' : ''}`} onClick={() => setSearchParams({ id: r.id })}>
                        <span className="req-item__date" aria-hidden="true">
                          <span className="req-item__day">{formatWeekday(r.requestedDate)}</span>
                          <span className="req-item__num">{dayOfMonth(r.requestedDate)}</span>
                        </span>
                        <span className="req-item__body">
                          <span className="req-item__title" dir="auto">{r.tubeWellName}</span>
                          <span className="req-item__meta">
                            <span className="ltr">{r.id}</span> · {formatTime(r.requestedTime)}
                          </span>
                        </span>
                        <Badge value={r.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <div className="split__details">
              <Card>{selected ? <RequestDetails request={selected} viewer="farmer" onChanged={reload} /> : <EmptyState title={t('requests.selectOne')} />}</Card>
            </div>
          </div>
        )}
      </DataState>
    </div>
  );
}
