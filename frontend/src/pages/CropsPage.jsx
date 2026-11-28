import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Plus, Sprout, TriangleExclamationPoint, Wheat } from 'lucide-react';
import { Button, ConfirmDialog, DataState, EmptyState, FilterChips, PageHeader, SearchInput, SelectInput, Skeleton, StatCard, errorMessage } from '../components/ui';
import { CropCard } from '../components/crops/CropCard';
import { CropFormModal } from '../components/crops/CropFormModal';
import { CropDetailsModal } from '../components/crops/CropDetailsModal';
import { cropService } from '../api/cropService';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { CROP_HEALTH, CROP_STAGES } from '../utils/constants';
import { tv } from '../utils/format';

const sorters = {
  name: (a, b) => tv(a.name).localeCompare(tv(b.name)),
  harvest: (a, b) => a.expectedHarvest.localeCompare(b.expectedHarvest),
  progress: (a, b) => b.progress - a.progress,
  area: (a, b) => b.areaAcres - a.areaAcres,
};

export default function CropsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: crops, loading, error, reload, setData } = useAsync(() => cropService.list(), []);

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [stage, setStage] = useState('');
  const [health, setHealth] = useState('');
  const [sort, setSort] = useState('name');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    if (!crops) return [];
    const q = search.trim().toLowerCase();
    return crops
      .filter((c) => !q || `${c.name} ${tv(c.name)} ${c.variety} ${c.field}`.toLowerCase().includes(q))
      .filter((c) => !stage || c.stage === stage)
      .filter((c) => !health || c.health === health)
      .sort(sorters[sort]);
  }, [crops, search, stage, health, sort]);

  const counts = useMemo(() => {
    const result = { all: crops?.length ?? 0 };
    CROP_HEALTH.forEach((h) => (result[h] = crops?.filter((c) => c.health === h).length ?? 0));
    return result;
  }, [crops]);
  const stat = (value) => (error && !crops ? '—' : value);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (crop) => {
    setViewing(null);
    setEditing(crop);
    setFormOpen(true);
  };

  const handleSave = async (values) => {
    try {
      if (editing) {
        const updated = await cropService.update(editing.id, values);
        setData((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        toast.success(t('crops.updated', { name: tv(updated.name) }));
      } else {
        const created = await cropService.create(values);
        setData((list) => [created, ...list]);
        toast.success(t('crops.added', { name: tv(created.name) }));
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  };

  const handleDelete = async () => {
    setDeleteBusy(true);
    try {
      await cropService.remove(deleting.id);
      setData((list) => list.filter((c) => c.id !== deleting.id));
      toast.success(t('crops.deleted', { name: tv(deleting.name) }));
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setDeleteBusy(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStage('');
    setHealth('');
  };

  const sortOptions = ['name', 'harvest', 'progress', 'area'].map((value) => ({ value, label: t(`crops.sort.${value}`) }));

  return (
    <div className="page">
      <PageHeader
        title={t('nav.crops')}
        description={t('crops.description')}
        actions={
          <Button icon={Plus} onClick={openAdd}>
            {t('crops.add')}
          </Button>
        }
      />

      <section className="grid grid-4" aria-label={t('crops.summary')}>
        {loading ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={92} radius={14} />)
        ) : (
          <>
            <StatCard icon={Sprout} label={t('crops.total')} value={stat(counts.all)} tone="green" />
            <StatCard icon={CircleCheck} label={tv('Healthy')} value={stat(counts.Healthy)} tone="green" />
            <StatCard icon={TriangleExclamationPoint} label={tv('Needs attention')} value={stat(counts['Needs attention'])} tone="yellow" />
            <StatCard icon={TriangleExclamationPoint} label={tv('Critical')} value={stat(counts.Critical)} tone="red" />
          </>
        )}
      </section>

      <section>
        <div className="toolbar">
          <SearchInput className="toolbar__search" value={search} onChange={setSearch} placeholder={t('crops.searchPlaceholder')} label={t('crops.searchLabel')} />
          <SelectInput aria-label={t('crops.filterStage')} value={stage} onChange={(e) => setStage(e.target.value)} options={CROP_STAGES} translate={tv} placeholder={t('crops.allStages')} />
          <SelectInput aria-label={t('crops.sortLabel')} value={sort} onChange={(e) => setSort(e.target.value)} options={sortOptions} />
        </div>
        <div className="row-between wrap" style={{ marginBottom: 'var(--space-5)' }}>
          <FilterChips
            label={t('crops.filterHealth')}
            value={health}
            onChange={setHealth}
            options={[{ value: '', label: t('common.all'), count: counts.all }, ...CROP_HEALTH.map((h) => ({ value: h, label: tv(h), count: counts[h] }))]}
          />
          {!loading && <span className="results-count">{t('crops.showing', { shown: filtered.length, total: counts.all })}</span>}
        </div>

        <DataState
          loading={loading}
          error={error}
          onRetry={reload}
          isEmpty={filtered.length === 0}
          skeleton={
            <div className="crop-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} height={320} radius={14} />
              ))}
            </div>
          }
          empty={
            search || stage || health ? (
              <EmptyState
                title={t('crops.noMatchTitle')}
                message={t('common.noMatchText')}
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    {t('common.clearFilters')}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Wheat}
                title={t('crops.emptyTitle')}
                message={t('crops.emptyText')}
                action={
                  <Button icon={Plus} onClick={openAdd}>
                    {t('crops.add')}
                  </Button>
                }
              />
            )
          }
        >
          <div className="crop-grid">
            {filtered.map((crop) => (
              <CropCard key={crop.id} crop={crop} onView={setViewing} onEdit={openEdit} onDelete={setDeleting} />
            ))}
          </div>
        </DataState>
      </section>

      <CropFormModal open={formOpen} crop={editing} onClose={() => setFormOpen(false)} onSubmit={handleSave} />
      <CropDetailsModal crop={viewing} onClose={() => setViewing(null)} onEdit={openEdit} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('crops.deleteTitle')}
        message={deleting ? t('crops.deleteMessage', { name: tv(deleting.name), field: deleting.field }) : ''}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
        loading={deleteBusy}
      />
    </div>
  );
}
