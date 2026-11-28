import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, CircleCheck, Lightbulb, MapPin, RotateCcw, Sprout, TriangleExclamationPoint } from 'lucide-react';
import { Badge, Button, DataState, EmptyState, FilterChips, LoadingBlock, Modal, MockDataNotice, PageHeader, SearchInput, SegmentedControl, SelectInput, Skeleton, StatCard, errorMessage } from '../components/ui';
import { CATEGORY_ICONS, RecommendationCard } from '../components/recommendations/RecommendationCard';
import { recommendationService } from '../api/recommendationService';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { PRIORITIES, RECOMMENDATION_CATEGORIES } from '../utils/constants';
import { formatRelativeTime, localized, tv } from '../utils/format';

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

export default function RecommendationsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, reload, setData } = useAsync(() => recommendationService.list(), []);

  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [status, setStatus] = useState('open');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const id = searchParams.get('open');
    if (id && data) {
      const rec = data.find((r) => r.id === id);
      if (rec) setSelected(rec);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, data, setSearchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? [])
      .filter((r) => status === 'all' || r.status === status)
      .filter((r) => !category || r.category === category)
      .filter((r) => !priority || r.priority === priority)
      .filter((r) => !q || `${localized(r, 'title')} ${localized(r, 'summary')} ${r.title} ${r.crop} ${tv(r.crop)} ${r.field}`.toLowerCase().includes(q))
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.createdAt.localeCompare(a.createdAt));
  }, [data, status, category, priority, search]);

  const open = (data ?? []).filter((r) => r.status === 'open');
  const counts = {
    high: open.filter((r) => r.priority === 'High').length,
    open: open.length,
    done: (data ?? []).filter((r) => r.status === 'done').length,
  };
  const categoryCount = (c) => (data ?? []).filter((r) => (status === 'all' || r.status === status) && (!c || r.category === c)).length;

  const toggleDone = async (rec) => {
    const nextStatus = rec.status === 'done' ? 'open' : 'done';
    setBusyId(rec.id);
    try {
      const updated = await recommendationService.updateStatus(rec.id, nextStatus);
      setData((list) => list.map((r) => (r.id === updated.id ? updated : r)));
      if (selected?.id === rec.id) setSelected(updated);
      toast.success(nextStatus === 'done' ? t('recommendations.markedDone') : t('recommendations.reopened'));
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusyId(null);
    }
  };

  const SelectedIcon = selected ? CATEGORY_ICONS[selected.category] || Lightbulb : Lightbulb;

  return (
    <div className="page">
      <PageHeader title={t('recommendations.title')} description={t('recommendations.description')} actions={<MockDataNotice>{t('recommendations.sample')}</MockDataNotice>} />

      <section className="grid grid-3">
        {loading ? (
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={92} radius={14} />)
        ) : (
          <>
            <StatCard icon={TriangleExclamationPoint} label={t('recommendations.highPriority')} value={counts.high} hint={t('recommendations.actFirst')} tone="red" />
            <StatCard icon={Lightbulb} label={t('recommendations.openCount')} value={counts.open} tone="yellow" />
            <StatCard icon={CircleCheck} label={t('recommendations.completed')} value={counts.done} tone="green" />
          </>
        )}
      </section>

      <section>
        <div className="toolbar">
          <SearchInput className="toolbar__search" value={search} onChange={setSearch} placeholder={t('recommendations.searchPlaceholder')} label={t('recommendations.searchLabel')} />
          <SelectInput aria-label={t('recommendations.filterPriority')} value={priority} onChange={(e) => setPriority(e.target.value)} options={PRIORITIES} translate={tv} placeholder={t('recommendations.allPriorities')} />
          <SegmentedControl
            label={t('common.status')}
            value={status}
            onChange={setStatus}
            options={[
              { value: 'open', label: t('recommendations.statusOpen') },
              { value: 'done', label: t('recommendations.statusDone') },
              { value: 'all', label: t('common.all') },
            ]}
          />
        </div>
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <FilterChips
            label={t('recommendations.filterCategory')}
            value={category}
            onChange={setCategory}
            options={[{ value: '', label: t('recommendations.allCategories'), count: categoryCount('') }, ...RECOMMENDATION_CATEGORIES.map((c) => ({ value: c, label: tv(c), count: categoryCount(c) }))]}
          />
        </div>

        <DataState
          loading={loading}
          error={error}
          onRetry={reload}
          isEmpty={!filtered.length}
          skeleton={<LoadingBlock rows={4} height={90} />}
          empty={
            <EmptyState
              icon={CircleCheck}
              title={status === 'open' ? t('recommendations.caughtUp') : t('recommendations.noneFound')}
              message={status === 'open' ? t('recommendations.caughtUpText') : t('common.noMatchText')}
            />
          }
        >
          <div className="grid grid-2">
            {filtered.map((rec) => (
              <RecommendationCard key={rec.id} recommendation={rec} onView={setSelected} onToggleDone={toggleDone} busy={busyId === rec.id} />
            ))}
          </div>
        </DataState>
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? localized(selected, 'title') : ''}
        description={selected ? localized(selected, 'summary') : ''}
        footer={
          selected && (
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                {t('common.close')}
              </Button>
              <Button icon={selected.status === 'done' ? RotateCcw : Check} onClick={() => toggleDone(selected)} loading={busyId === selected.id}>
                {selected.status === 'done' ? t('recommendations.reopen') : t('recommendations.markDone')}
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="stack">
            <div className="row wrap">
              <Badge value={selected.priority} />
              <Badge variant="neutral">
                <SelectedIcon size={12} aria-hidden="true" /> {tv(selected.category)}
              </Badge>
              {selected.status === 'done' && <Badge variant="green">{t('recommendations.done')}</Badge>}
              <span className="text-xs muted">{formatRelativeTime(selected.createdAt)}</span>
            </div>
            <div className="detail-panel row wrap" style={{ gap: 'var(--space-5)' }}>
              <span className="row text-sm" style={{ gap: 6 }}>
                <Sprout size={15} aria-hidden="true" /> {tv(selected.crop)}
              </span>
              <span className="row text-sm" style={{ gap: 6 }}>
                <MapPin size={15} aria-hidden="true" /> {selected.field}
              </span>
            </div>
            <div>
              <p className="fw-600 text-sm" style={{ marginBottom: 12 }}>
                {t('recommendations.steps')}
              </p>
              <ol className="steps-list">
                {localized(selected, 'details').map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
            <p className="text-xs muted">{t('recommendations.disclaimer')}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
