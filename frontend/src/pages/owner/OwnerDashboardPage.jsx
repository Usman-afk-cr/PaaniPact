import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, ArrowRight, CircleCheck, Droplets, Hourglass, Inbox, Plus, Power, ToggleRight } from 'lucide-react';
import { Badge, Card, DataState, EmptyState, LoadingBlock, Skeleton, StatCard, Toggle, errorMessage } from '../../components/ui';
import { ActivityFeed } from '../../components/activity/ActivityFeed';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tubeWellService } from '../../api/tubeWellService';
import { requestService } from '../../api/requestService';
import { activityService } from '../../api/activityService';
import { formatRelativeTime, formatShortDate, formatTime } from '../../utils/format';
import '../../components/tubewells/tubewells.css';
import '../../components/requests/requests.css';

/** Tube well owner home: requests and availability at a glance. */
export default function OwnerDashboardPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const wells = useAsync(() => tubeWellService.listMine(), [], { refreshOn: ['tube-wells'] });
  const requests = useAsync(() => requestService.listIncoming(), [], { refreshOn: ['requests'] });
  const activity = useAsync(() => activityService.list({ limit: 8 }), [], { refreshOn: ['activity'] });

  const list = wells.data ?? [];
  const reqs = requests.data ?? [];
  const pending = reqs.filter((r) => r.status === 'Pending');
  const accepted = reqs.filter((r) => r.status === 'Accepted');
  const recent = [...reqs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const loadingStats = wells.loading || requests.loading;

  const toggleAvailable = async (tw, on) => {
    try {
      await tubeWellService.updateAvailability(tw.id, { availability: on ? 'Available' : 'Unavailable' });
      toast.success(t('owner.availabilityChanged', { name: tw.name, status: t(`values.${on ? 'Available' : 'Unavailable'}`) }));
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  };

  return (
    <div className="page">
      <section className="welcome welcome--owner">
        <div className="welcome__text">
          <h1 className="welcome__title">{t('owner.welcome', { name: user.name.split(' ').slice(-1)[0] })}</h1>
          <p className="welcome__subtitle">{t('owner.welcomeText')}</p>
        </div>
        <div className="welcome__actions">
          <Link to="/owner/requests" className="btn btn--primary btn--md">
            <Inbox size={16} aria-hidden="true" /> {t('owner.reviewRequests', { count: pending.length })}
          </Link>
        </div>
      </section>

      <section className="grid grid-4">
        {loadingStats ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={92} radius={14} />)
        ) : (
          <>
            <StatCard icon={Droplets} label={t('owner.totalWells')} value={list.length} tone="blue" />
            <StatCard icon={Power} label={t('owner.activeWells')} value={list.filter((w) => w.isActive && w.availability === 'Available').length} hint={t('owner.activeWellsHint')} tone="green" />
            <StatCard icon={Hourglass} label={t('owner.pendingRequests')} value={pending.length} hint={t('owner.pendingHint')} tone="yellow" />
            <StatCard icon={CircleCheck} label={t('owner.acceptedRequests')} value={accepted.length} hint={t('owner.acceptedHint')} tone="green" />
          </>
        )}
      </section>

      <section className="grid grid-main-side">
        <Card
          title={t('owner.recentRequests')}
          icon={Inbox}
          action={
            <Link to="/owner/requests" className="see-all">
              {t('common.seeAll')} <ArrowRight size={14} aria-hidden="true" className="rtl-flip" />
            </Link>
          }
        >
          <DataState
            loading={requests.loading}
            error={requests.error}
            onRetry={requests.reload}
            isEmpty={!recent.length}
            skeleton={<LoadingBlock rows={4} height={44} />}
            empty={<EmptyState icon={Inbox} title={t('owner.noRequests')} message={t('owner.noRequestsText')} />}
          >
            {() => (
              <ul className="req-list">
                {recent.map((r) => (
                  <li key={r.id}>
                    <Link to={`/owner/requests?id=${r.id}`} className="req-item plain-link">
                      <span className="req-item__body">
                        <span className="req-item__title" dir="auto">
                          {r.farmerName} → {r.tubeWellName}
                        </span>
                        <span className="req-item__meta">
                          <span className="ltr">{r.id}</span> · {formatShortDate(r.requestedDate)} {formatTime(r.requestedTime)} · {formatRelativeTime(r.createdAt)}
                        </span>
                      </span>
                      <Badge value={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Card>

        <Card
          title={t('owner.wellAvailability')}
          icon={ToggleRight}
          action={
            <Link to="/owner/availability" className="see-all">
              {t('owner.manage')} <ArrowRight size={14} aria-hidden="true" className="rtl-flip" />
            </Link>
          }
        >
          <DataState
            loading={wells.loading}
            error={wells.error}
            onRetry={wells.reload}
            isEmpty={!list.length}
            skeleton={<LoadingBlock rows={3} height={40} />}
            empty={
              <EmptyState
                icon={Droplets}
                title={t('owner.noWells')}
                message={t('owner.noWellsText')}
                action={
                  <Link to="/owner/tube-wells?new=1" className="btn btn--primary btn--md">
                    <Plus size={16} aria-hidden="true" /> {t('tubeWell.registerTitle')}
                  </Link>
                }
              />
            }
          >
            {() => (
              <ul className="quick-wells">
                {list.map((tw) => (
                  <li key={tw.id}>
                    <div className="quick-wells__name">
                      <p className="fw-600 text-sm">{tw.name}</p>
                      <Badge value={tw.availability} />
                    </div>
                    <Toggle
                      label={<span className="sr-only">{t('owner.availableToggle', { name: tw.name })}</span>}
                      checked={tw.availability === 'Available'}
                      onChange={(e) => toggleAvailable(tw, e.target.checked)}
                      disabled={!tw.isActive}
                    />
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Card>
      </section>

      <section className="grid grid-main-side">
        <Card title={t('owner.recentActivity')} icon={Activity}>
          <DataState loading={activity.loading} error={activity.error} onRetry={activity.reload} skeleton={<LoadingBlock rows={4} />}>
            {() => <ActivityFeed entries={activity.data} />}
          </DataState>
        </Card>
        <Card title={t('owner.quickActions')}>
          <div className="quick-actions">
            <Link to="/owner/tube-wells?new=1" className="quick-action">
              <Plus size={20} aria-hidden="true" /> {t('tubeWell.registerTitle')}
            </Link>
            <Link to="/owner/requests" className="quick-action">
              <Inbox size={20} aria-hidden="true" /> {t('nav.incomingRequests')}
            </Link>
            <Link to="/owner/availability" className="quick-action">
              <ToggleRight size={20} aria-hidden="true" /> {t('nav.availability')}
            </Link>
          </div>
        </Card>
      </section>
      {requests.error && <p className="text-sm muted">{errorMessage(requests.error, t)}</p>}
    </div>
  );
}
