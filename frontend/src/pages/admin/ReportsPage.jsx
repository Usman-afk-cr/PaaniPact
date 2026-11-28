import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, BarChart3, ClipboardList, Droplets, Percent, ShieldCheck, TrendingUp } from 'lucide-react';
import { Badge, Card, DataState, EmptyState, FilterChips, LoadingBlock, PageHeader, SearchInput, Skeleton, StatCard } from '../../components/ui';
import { DonutChart, HorizontalBarChart, RequestsTrendChart } from '../../components/charts/AdminCharts';
import { useActivityText } from '../../components/activity/ActivityFeed';
import { adminService } from '../../api/adminService';
import { activityService } from '../../api/activityService';
import { useAsync } from '../../hooks/useAsync';
import { formatDateTime } from '../../utils/format';

/** Admin: analytics and the complete activity log (who did what, on whose behalf). */
export default function ReportsPage() {
  const { t } = useTranslation();
  const reports = useAsync(() => adminService.getReports(), [], { refreshOn: ['requests', 'tube-wells'] });
  const activity = useAsync(() => activityService.list({ limit: 500 }), [], { refreshOn: ['activity'] });
  const text = useActivityText();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [behalfOnly, setBehalfOnly] = useState(false);

  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (activity.data ?? [])
      .filter((e) => !role || e.actor.role === role)
      .filter((e) => !behalfOnly || e.onBehalfOf)
      .filter((e) => !q || `${text(e)} ${e.target?.id}`.toLowerCase().includes(q));
  }, [activity.data, role, search, behalfOnly, text]);

  const r = reports.data;

  return (
    <div className="page">
      <PageHeader title={t('nav.reports')} description={t('admin.reportsDescription')} />

      <section className="grid grid-4">
        {reports.loading || !r ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={92} radius={14} />)
        ) : (
          <>
            <StatCard icon={ClipboardList} label={t('admin.totalRequests')} value={r.responseStats.total} tone="blue" />
            <StatCard icon={Percent} label={t('admin.responseRate')} value={`${r.responseStats.responseRate}%`} hint={t('admin.responseRateHint')} tone="green" />
            <StatCard icon={TrendingUp} label={t('admin.acceptanceRate')} value={`${r.responseStats.acceptanceRate}%`} hint={t('admin.acceptanceRateHint')} tone="yellow" />
            <StatCard icon={ShieldCheck} label={t('admin.interventions')} value={r.responseStats.adminInterventions} hint={t('admin.interventionsHint')} tone="neutral" />
          </>
        )}
      </section>

      <section className="grid grid-main-side">
        <Card title={t('admin.requestsPerWeek')} icon={TrendingUp}>
          <DataState loading={reports.loading} error={reports.error} onRetry={reports.reload} skeleton={<Skeleton height={260} />}>
            {() => <RequestsTrendChart data={r.requestsByWeek} />}
          </DataState>
        </Card>
        <Card title={t('admin.wellsByAvailability')} icon={Droplets}>
          <DataState loading={reports.loading} error={reports.error} skeleton={<Skeleton height={260} />}>
            {() => <DonutChart data={r.wellsByAvailability} />}
          </DataState>
        </Card>
      </section>

      <section className="grid grid-2">
        <Card title={t('admin.topWells')} icon={BarChart3}>
          <DataState loading={reports.loading} error={reports.error} isEmpty={!r?.topTubeWells.length} skeleton={<Skeleton height={240} />}>
            {() => <HorizontalBarChart data={r.topTubeWells} />}
          </DataState>
        </Card>
        <Card title={t('admin.requestsByTehsil')} icon={BarChart3}>
          <DataState loading={reports.loading} error={reports.error} isEmpty={!r?.requestsByTehsil.length} skeleton={<Skeleton height={240} />}>
            {() => <HorizontalBarChart data={r.requestsByTehsil} />}
          </DataState>
        </Card>
      </section>

      <Card title={t('admin.activityLog')} subtitle={t('admin.activityLogHint')} icon={Activity}>
        <div className="toolbar">
          <SearchInput className="toolbar__search" value={search} onChange={setSearch} placeholder={t('admin.searchActivity')} label={t('admin.searchActivity')} />
          <label className="checkbox">
            <input type="checkbox" checked={behalfOnly} onChange={(e) => setBehalfOnly(e.target.checked)} />
            {t('admin.onBehalfOnly')}
          </label>
        </div>
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <FilterChips
            label={t('admin.filterRole')}
            value={role}
            onChange={setRole}
            options={[{ value: '', label: t('common.all') }, ...['farmer', 'owner', 'admin'].map((x) => ({ value: x, label: t(`roles.${x}`) }))]}
          />
        </div>
        <DataState loading={activity.loading} error={activity.error} onRetry={activity.reload} isEmpty={!entries.length} skeleton={<LoadingBlock rows={8} />} empty={<EmptyState title={t('activity.empty')} />}>
          {() => (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('admin.when')}</th>
                    <th>{t('admin.who')}</th>
                    <th>{t('admin.what')}</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id}>
                      <td className="muted text-sm">{formatDateTime(e.at)}</td>
                      <td>
                        <span className="fw-600">{e.actor.name}</span>
                        <br />
                        <Badge value={e.actor.role}>{t(`roles.${e.actor.role}`)}</Badge>
                      </td>
                      <td className="activity-cell">
                        {text(e)}
                        {e.onBehalfOf && (
                          <span className="text-xs muted" style={{ display: 'block' }}>
                            <ShieldCheck size={12} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> {t('admin.adminActionNote')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DataState>
      </Card>
    </div>
  );
}
