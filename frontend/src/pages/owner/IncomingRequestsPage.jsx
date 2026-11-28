import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Clock, Droplets, Eye, Inbox, MapPin, MessageSquare, Navigation, Phone, User } from 'lucide-react';
import { Badge, Button, Card, DataState, EmptyState, FilterChips, LoadingBlock, Modal, PageHeader } from '../../components/ui';
import { RequestActions } from '../../components/requests/RequestActions';
import { RequestDetails } from '../../components/requests/RequestDetails';
import { requestService } from '../../api/requestService';
import { useAsync } from '../../hooks/useAsync';
import { formatDate, formatRelativeTime, formatTime, tv } from '../../utils/format';
import { formatDistance } from '../../utils/geo';
import '../../components/requests/requests.css';

const TABS = ['Pending', 'Alternative Proposed', 'Accepted'];

/** One incoming request with the key facts and quick actions. */
function IncomingCard({ request: r, onView, onChanged }) {
  const { t } = useTranslation();
  return (
    <article className={`incoming-card incoming-card--${r.status.replace(/\s+/g, '-').toLowerCase()}`}>
      <div className="incoming-card__head">
        <div className="min-w-0">
          <p className="text-xs muted">
            <span className="ltr">{r.id}</span> · {formatRelativeTime(r.createdAt)}
          </p>
          <h3>{r.farmerName}</h3>
          <p className="text-sm muted">{r.tubeWellName}</p>
        </div>
        <Badge value={r.status} dot />
      </div>
      <div className="incoming-card__facts">
        <span>
          <CalendarDays size={14} aria-hidden="true" /> <strong>{formatDate(r.requestedDate)}</strong>
        </span>
        <span>
          <Clock size={14} aria-hidden="true" /> <strong>{formatTime(r.requestedTime)}</strong> · {t('format.hours', { count: r.durationHours })}
        </span>
        <span>
          <Droplets size={14} aria-hidden="true" /> <strong>{t('requests.acresToIrrigate', { value: r.waterRequirementAcres })}</strong>
        </span>
        <span>
          <Navigation size={14} aria-hidden="true" /> {r.distanceKm !== null ? formatDistance(r.distanceKm) : '—'}
        </span>
        <span>
          <MapPin size={14} aria-hidden="true" /> {r.farmLocation?.label ?? '—'}
        </span>
        <span>
          <Phone size={14} aria-hidden="true" /> <span className="ltr">{r.farmerPhone}</span>
        </span>
      </div>
      {r.message && (
        <p className="text-sm">
          <MessageSquare size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> <bdi>“{r.message}”</bdi>
        </p>
      )}
      {r.status === 'Alternative Proposed' && r.ownerResponse?.proposedDate && (
        <p className="text-sm muted">{t('owner.waitingForFarmer', { date: formatDate(r.ownerResponse.proposedDate), time: formatTime(r.ownerResponse.proposedTime) })}</p>
      )}
      <div className="row wrap" style={{ justifyContent: 'space-between' }}>
        <Button variant="ghost" size="sm" icon={Eye} onClick={() => onView(r)}>
          {t('common.viewDetails')}
        </Button>
      </div>
      <RequestActions request={r} onChanged={onChanged} size="sm" />
    </article>
  );
}

/** Owner: review requests from farmers – accept, reject, propose another time, complete. */
export default function IncomingRequestsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, reload } = useAsync(() => requestService.listIncoming(), [], { refreshOn: ['requests'] });
  const [tab, setTab] = useState('Pending');

  const open = useMemo(() => (data ?? []).filter((r) => TABS.includes(r.status)).sort((a, b) => a.requestedDate.localeCompare(b.requestedDate)), [data]);
  const shown = open.filter((r) => r.status === tab);
  const viewing = (data ?? []).find((r) => r.id === searchParams.get('id')) ?? null;

  return (
    <div className="page">
      <PageHeader title={t('nav.incomingRequests')} description={t('owner.incomingDescription')} />

      <FilterChips
        label={t('requests.filterStatus')}
        value={tab}
        onChange={setTab}
        options={TABS.map((s) => ({ value: s, label: tv(s), count: open.filter((r) => r.status === s).length }))}
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={!shown.length}
        skeleton={<LoadingBlock rows={3} height={120} />}
        empty={
          <Card>
            <EmptyState icon={Inbox} title={t('owner.noneInTab', { status: tv(tab) })} message={t('owner.noneInTabText')} />
          </Card>
        }
      >
        <div className="grid grid-2">
          {shown.map((r) => (
            <IncomingCard key={r.id} request={r} onView={(req) => setSearchParams({ id: req.id })} onChanged={reload} />
          ))}
        </div>
      </DataState>

      <p className="text-xs muted">
        <User size={12} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> {t('owner.privacyNote')}
      </p>

      <Modal open={Boolean(viewing)} onClose={() => setSearchParams({})} title={t('requests.detailsTitle')} size="lg">
        {viewing && <RequestDetails request={viewing} viewer="owner" onChanged={reload} />}
      </Modal>
    </div>
  );
}
