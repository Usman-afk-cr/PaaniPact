import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, ArrowRight, BarChart3, CalendarDays, CircleCheck, ClipboardList, Droplets, Hourglass, Power, ShieldCheck, UserCog, UserPlus, Users } from 'lucide-react';
import { Badge, Card, DataState, LoadingBlock, Skeleton, StatCard } from '../../components/ui';
import { ActivityFeed } from '../../components/activity/ActivityFeed';
import { RegistrationsChart, RequestStatusDonut } from '../../components/charts/AdminCharts';
import { adminService } from '../../api/adminService';
import { activityService } from '../../api/activityService';
import { useAsync } from '../../hooks/useAsync';
import { formatDate, formatRelativeTime, initials } from '../../utils/format';

function SeeAll({ to }) {
  const { t } = useTranslation();
  return (
    <Link to={to} className="see-all">
      {t('common.seeAll')} <ArrowRight size={14} aria-hidden="true" className="rtl-flip" />
    </Link>
  );
}

/** Admin overview: platform-wide numbers, charts, recent registrations, requests and activity. */
export default function AdminOverviewPage() {
  const { t } = useTranslation();
  const overview = useAsync(() => adminService.getOverview(), [], { refreshOn: ['users', 'tube-wells', 'requests'] });
  const activity = useAsync(() => activityService.list({ limit: 10 }), [], { refreshOn: ['activity'] });
  const d = overview.data;

  return (
    <div className="page">
      <section className="welcome welcome--admin">
        <div className="welcome__text">
          <p className="welcome__date">
            <CalendarDays size={15} aria-hidden="true" /> {formatDate(new Date())}
          </p>
          <h1 className="welcome__title">{t('admin.overviewTitle')}</h1>
          <p className="welcome__subtitle">{t('admin.overviewText')}</p>
        </div>
        <div className="welcome__actions">
          <Link to="/admin/tube-well-management?new=1" className="btn btn--primary btn--md">
            <Droplets size={16} aria-hidden="true" /> {t('tubeWell.registerForOwner')}
          </Link>
          <Link to="/admin/reports" className="btn btn--secondary btn--md">
            <BarChart3 size={16} aria-hidden="true" /> {t('nav.reports')}
          </Link>
        </div>
      </section>

      <section className="grid grid-3">
        {overview.loading || !d ? (
          Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={92} radius={14} />)
        ) : (
          <>
            <StatCard icon={Users} label={t('admin.totalFarmers')} value={d.stats.farmers} tone="green" />
            <StatCard icon={UserCog} label={t('admin.totalOwners')} value={d.stats.owners} tone="blue" />
            <StatCard icon={Droplets} label={t('admin.totalWells')} value={d.stats.tubeWells} hint={t('admin.pendingVerification', { count: d.stats.pendingVerification })} tone="blue" />
            <StatCard icon={Power} label={t('admin.activeWells')} value={d.stats.activeTubeWells} hint={t('admin.activeWellsHint')} tone="green" />
            <StatCard icon={Hourglass} label={t('admin.pendingRequests')} value={d.stats.pendingRequests} tone="yellow" />
            <StatCard icon={CircleCheck} label={t('admin.completedRequests')} value={d.stats.completedRequests} tone="green" />
          </>
        )}
      </section>

      <section className="grid grid-main-side">
        <Card title={t('admin.registrationsChart')} subtitle={t('admin.registrationsChartHint')} icon={UserPlus}>
          <DataState loading={overview.loading} error={overview.error} onRetry={overview.reload} skeleton={<Skeleton height={260} />}>
            {() => <RegistrationsChart data={d.registrationsByMonth} />}
          </DataState>
        </Card>
        <Card title={t('admin.requestsByStatus')} icon={ClipboardList}>
          <DataState loading={overview.loading} error={overview.error} onRetry={overview.reload} skeleton={<Skeleton height={260} />}>
            {() => <RequestStatusDonut data={d.requestsByStatus} />}
          </DataState>
        </Card>
      </section>

      <section className="grid grid-3">
        <Card title={t('admin.recentRegistrations')} icon={UserPlus} action={<SeeAll to="/admin/farmers" />}>
          <DataState loading={overview.loading} error={overview.error} skeleton={<LoadingBlock rows={5} />}>
            {() => (
              <ul className="list-plain">
                {d.recentUsers.map((u) => (
                  <li key={u.id}>
                    <span className={`avatar avatar--${u.role}`} aria-hidden="true" style={{ width: 32, height: 32, fontSize: 11 }}>
                      {initials(u.name)}
                    </span>
                    <div className="list-plain__main">
                      <p className="fw-600 text-sm">{u.name}</p>
                      <p className="text-xs muted">
                        {t(`roles.${u.role}`)} · {formatRelativeTime(u.createdAt)}
                      </p>
                    </div>
                    {u.status !== 'active' && <Badge value={u.status}>{t('values.inactive')}</Badge>}
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Card>
        <Card title={t('admin.recentRequests')} icon={ClipboardList} action={<SeeAll to="/admin/requests" />}>
          <DataState loading={overview.loading} error={overview.error} skeleton={<LoadingBlock rows={5} />}>
            {() => (
              <ul className="list-plain">
                {d.recentRequests.map((r) => (
                  <li key={r.id}>
                    <div className="list-plain__main">
                      <p className="fw-600 text-sm">
                        {r.farmerName} → <span className="ltr">{r.tubeWellId}</span>
                      </p>
                      <p className="text-xs muted">
                        <span className="ltr">{r.id}</span> · {formatRelativeTime(r.createdAt)}
                      </p>
                    </div>
                    <Badge value={r.status} />
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Card>
        <Card title={t('admin.userActivity')} icon={Activity} action={<SeeAll to="/admin/reports" />}>
          <DataState loading={activity.loading} error={activity.error} skeleton={<LoadingBlock rows={5} />}>
            {() => <ActivityFeed entries={activity.data.slice(0, 6)} />}
          </DataState>
        </Card>
      </section>

      <p className="info-note">
        <ShieldCheck size={16} aria-hidden="true" /> {t('admin.accountabilityNote')}
      </p>
    </div>
  );
}
