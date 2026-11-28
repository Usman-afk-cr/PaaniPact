import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CalendarDays, ClipboardList, CloudSun, Droplets, Grid2x2, Lightbulb, MapPin, Plus, Sprout, TrendingUp } from 'lucide-react';
import { Badge, Card, DataState, LoadingBlock, MockDataNotice, ProgressBar, Skeleton, StatCard, errorMessage } from '../components/ui';
import { CurrentWeatherCard } from '../components/weather/CurrentWeatherCard';
import { TemperatureChart } from '../components/charts/TemperatureChart';
import { CropDistributionChart } from '../components/charts/CropDistributionChart';
import { RecommendationCard } from '../components/recommendations/RecommendationCard';
import { PriceChange } from '../components/market/PriceChange';
import { healthTone } from '../components/crops/cropUtils';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../api/dashboardService';
import { cropService } from '../api/cropService';
import { weatherService } from '../api/weatherService';
import { marketService } from '../api/marketService';
import { recommendationService } from '../api/recommendationService';
import { requestService, OPEN_STATUSES } from '../api/requestService';
import { formatDate, formatPKR, formatShortDate, formatTime, tv } from '../utils/format';
import './DashboardPage.css';

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

function greetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return 'dashboard.goodMorning';
  if (hour < 17) return 'dashboard.goodAfternoon';
  return 'dashboard.goodEvening';
}

function SeeAll({ to, children }) {
  const { t } = useTranslation();
  return (
    <Link to={to} className="see-all">
      {children ?? t('common.seeAll')} <ArrowRight size={14} aria-hidden="true" className="rtl-flip" />
    </Link>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const summary = useAsync(() => dashboardService.getSummary(), [], { refreshOn: ['crops'] });
  const crops = useAsync(() => cropService.list(), [], { refreshOn: ['crops'] });
  const weather = useAsync(() => weatherService.getWeather(), []);
  const prices = useAsync(() => marketService.getPrices(), []);
  const recs = useAsync(() => recommendationService.list(), []);
  const requests = useAsync(() => requestService.listMine(), [], { refreshOn: ['requests'] });

  const firstName = user?.name?.split(' ').slice(-1)[0] ?? '';

  const homeMarketPrices = useMemo(() => {
    if (!prices.data) return [];
    const market = prices.data.some((p) => p.market === user?.district) ? user.district : 'Faisalabad';
    return prices.data.filter((p) => p.market === market).slice(0, 6);
  }, [prices.data, user]);

  const topRecommendations = useMemo(
    () =>
      (recs.data ?? [])
        .filter((r) => r.status !== 'done')
        .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority])
        .slice(0, 3),
    [recs.data],
  );

  const openRequests = (requests.data ?? []).filter((r) => OPEN_STATUSES.includes(r.status));
  const s = summary.data;

  return (
    <div className="dashboard">
      {/* ---------- Welcome ---------- */}
      <section className="welcome">
        <div className="welcome__text">
          <p className="welcome__date">
            <CalendarDays size={15} aria-hidden="true" /> {formatDate(new Date())}
          </p>
          <h1 className="welcome__title">{t(greetingKey(), { name: firstName })}</h1>
          <p className="welcome__subtitle">{t('dashboard.welcomeText')}</p>
        </div>
        <div className="welcome__actions">
          <Link to="/crops?new=1" className="btn btn--primary btn--md">
            <Plus size={16} aria-hidden="true" /> {t('crops.add')}
          </Link>
          <Link to="/nearby?category=tubewell" className="btn btn--secondary btn--md">
            <MapPin size={16} aria-hidden="true" /> {t('dashboard.findTubeWell')}
          </Link>
        </div>
      </section>

      {/* ---------- Active tube well requests ---------- */}
      {openRequests.length > 0 && (
        <Link to="/requests" className="request-strip plain-link">
          <ClipboardList size={18} aria-hidden="true" />
          <span className="request-strip__text">{t('dashboard.openRequests', { count: openRequests.length })}</span>
          <span className="request-strip__badges">
            {openRequests.slice(0, 3).map((r) => (
              <Badge key={r.id} value={r.status} />
            ))}
          </span>
          <ArrowRight size={16} aria-hidden="true" className="rtl-flip" />
        </Link>
      )}

      {/* ---------- Overview cards ---------- */}
      <section className="grid grid-4" aria-label={t('dashboard.overview')}>
        {summary.error ? (
          <div className="card summary-error" role="alert">
            <span>{t('dashboard.summaryError', { message: errorMessage(summary.error, t) })}</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={summary.reload}>
              {t('common.tryAgain')}
            </button>
          </div>
        ) : summary.loading || !s ? (
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="stat-card">
              <Skeleton width={46} height={46} radius={10} />
              <div style={{ flex: 1 }} className="stack-sm">
                <Skeleton width="50%" />
                <Skeleton width="70%" height={24} />
              </div>
            </div>
          ))
        ) : (
          <>
            <StatCard icon={Sprout} label={t('dashboard.totalCrops')} value={s.totalCrops} hint={t('dashboard.acresCultivated', { value: s.totalAreaAcres })} tone="green" />
            <StatCard icon={Grid2x2} label={t('dashboard.activeFields')} value={s.activeFields} hint={t('dashboard.activeFieldsHint')} tone="yellow" />
            <StatCard icon={CloudSun} label={t('nav.weather')} value={`${s.weather.temperature}°C`} hint={t(`weather.conditions.${s.weather.icon}`)} tone="blue" />
            <StatCard
              icon={Droplets}
              label={t('nav.irrigation')}
              value={tv(s.irrigation.systemStatus)}
              hint={
                s.irrigation.nextScheduled
                  ? t('dashboard.nextIrrigation', {
                      field: s.irrigation.nextScheduled.field.split(' –')[0],
                      when: `${formatShortDate(s.irrigation.nextScheduled.date)} ${formatTime(s.irrigation.nextScheduled.startTime)}`,
                    })
                  : t('dashboard.noIrrigation')
              }
              tone="blue"
            />
          </>
        )}
      </section>

      {/* ---------- Weather ---------- */}
      <section className="grid grid-main-side dashboard__row">
        <Card title={t('dashboard.weeklyTemperature')} subtitle={t('dashboard.weeklyTemperatureHint')} icon={CloudSun} action={<SeeAll to="/weather">{t('dashboard.forecast')}</SeeAll>}>
          <DataState loading={weather.loading} error={weather.error} onRetry={weather.reload} skeleton={<Skeleton height={260} />}>
            {() => <TemperatureChart forecast={weather.data.forecast} />}
          </DataState>
        </Card>
        <Card title={t('dashboard.weatherNow')} icon={CloudSun} action={<MockDataNotice />}>
          <DataState loading={weather.loading} error={weather.error} onRetry={weather.reload} skeleton={<LoadingBlock rows={5} />}>
            {() => <CurrentWeatherCard weather={weather.data} />}
          </DataState>
        </Card>
      </section>

      {/* ---------- Crops ---------- */}
      <section className="grid grid-main-side dashboard__row">
        <Card title={t('dashboard.cropOverview')} subtitle={t('dashboard.cropOverviewHint')} icon={Sprout} action={<SeeAll to="/crops" />}>
          <DataState
            loading={crops.loading}
            error={crops.error}
            onRetry={crops.reload}
            isEmpty={!crops.data?.length}
            skeleton={<LoadingBlock rows={4} height={40} />}
            empty={<p className="muted text-sm">{t('crops.emptyText')}</p>}
          >
            {() => (
              <ul className="crop-overview">
                {crops.data.slice(0, 5).map((crop) => (
                  <li key={crop.id} className="crop-overview__item">
                    <span className="crop-overview__avatar" aria-hidden="true">
                      {tv(crop.name).charAt(0)}
                    </span>
                    <div className="crop-overview__info">
                      <div className="row-between">
                        <span className="fw-600">
                          {tv(crop.name)} <span className="muted text-xs">· {crop.variety}</span>
                        </span>
                        <Badge value={crop.health} dot />
                      </div>
                      <div className="crop-overview__meta">
                        <span>{tv(crop.stage)}</span>
                        <span>{t('crops.plantedOn', { date: formatDate(crop.plantingDate) })}</span>
                      </div>
                      <ProgressBar value={crop.progress} tone={healthTone(crop.health)} size="sm" label={t('crops.progressOf', { name: tv(crop.name) })} />
                    </div>
                    <span className="crop-overview__pct ltr">{crop.progress}%</span>
                  </li>
                ))}
              </ul>
            )}
          </DataState>
        </Card>
        <Card title={t('dashboard.cropDistribution')} subtitle={t('dashboard.cropDistributionHint')} icon={Grid2x2}>
          <DataState
            loading={crops.loading}
            error={crops.error}
            onRetry={crops.reload}
            isEmpty={!crops.data?.length}
            skeleton={<Skeleton height={220} />}
            empty={<p className="muted text-sm">{t('crops.emptyText')}</p>}
          >
            {() => <CropDistributionChart crops={crops.data} />}
          </DataState>
        </Card>
      </section>

      {/* ---------- Market + recommendations ---------- */}
      <section className="grid grid-main-side dashboard__row">
        <Card
          title={t('nav.market')}
          subtitle={t('dashboard.marketHint', { market: tv(homeMarketPrices[0]?.market ?? '') })}
          icon={TrendingUp}
          action={
            <div className="row">
              <MockDataNotice />
              <SeeAll to="/market" />
            </div>
          }
        >
          <DataState loading={prices.loading} error={prices.error} onRetry={prices.reload} isEmpty={!homeMarketPrices.length} skeleton={<LoadingBlock rows={6} />}>
            {() => (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('market.crop')}</th>
                      <th className="num">{t('market.currentPrice')}</th>
                      <th className="num">{t('market.previousPrice')}</th>
                      <th className="num">{t('market.trendLabel')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {homeMarketPrices.map((p) => (
                      <tr key={p.id}>
                        <td className="fw-600">{tv(p.crop)}</td>
                        <td className="num fw-600">{formatPKR(p.currentPrice)}</td>
                        <td className="num muted">{formatPKR(p.previousPrice)}</td>
                        <td className="num">
                          <PriceChange current={p.currentPrice} previous={p.previousPrice} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DataState>
        </Card>

        <Card title={t('nav.recommendations')} subtitle={t('dashboard.recommendationsHint')} icon={Lightbulb} action={<SeeAll to="/recommendations" />}>
          <DataState loading={recs.loading} error={recs.error} onRetry={recs.reload} isEmpty={!topRecommendations.length} skeleton={<LoadingBlock rows={3} height={56} />}>
            {() => (
              <div className="stack-sm">
                {topRecommendations.map((rec) => (
                  <Link key={rec.id} to={`/recommendations?open=${rec.id}`} className="plain-link">
                    <RecommendationCard recommendation={rec} compact />
                  </Link>
                ))}
              </div>
            )}
          </DataState>
        </Card>
      </section>
    </div>
  );
}
