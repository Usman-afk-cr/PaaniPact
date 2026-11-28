import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Droplets, FlaskConical, Layers, Mountain, Thermometer } from 'lucide-react';
import { Badge, Card, DataState, FilterChips, LoadingBlock, MockDataNotice, PageHeader, Skeleton, StatCard } from '../components/ui';
import { LevelMeter } from '../components/soil/LevelMeter';
import { ScoreRing } from '../components/soil/ScoreRing';
import { MoistureTrendChart } from '../components/charts/MoistureTrendChart';
import { soilService } from '../api/soilService';
import { useAsync } from '../hooks/useAsync';
import { getLevel, LEVEL_VARIANT, scoreLabel, SOIL_RANGES, soilHealthScore } from '../utils/soil';
import { formatDate, tv } from '../utils/format';

const INDICATORS = ['ph', 'moisture', 'nitrogen', 'phosphorus', 'potassium', 'organicMatter', 'ec'];

export default function SoilPage() {
  const { t } = useTranslation();
  const { data: reports, loading, error, reload } = useAsync(() => soilService.getReports(), []);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (reports?.length && !reports.some((r) => r.id === selectedId)) setSelectedId(reports[0].id);
  }, [reports, selectedId]);

  const report = reports?.find((r) => r.id === selectedId);
  const score = report ? soilHealthScore(report) : 0;
  const scoreInfo = scoreLabel(score);

  const issues = useMemo(() => {
    if (!report) return [];
    return INDICATORS.map((key) => ({ key, level: getLevel(key, report[key]) })).filter((i) => i.level !== 'Optimal');
  }, [report]);

  const levelHint = (key, value, range) => t('soil.levelHint', { level: tv(getLevel(key, value)), range });

  return (
    <div className="page">
      <PageHeader title={t('nav.soil')} description={t('soil.description')} actions={<MockDataNotice>{t('soil.sampleReports')}</MockDataNotice>} />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={!reports?.length}
        skeleton={
          <div className="stack">
            <Skeleton height={36} width="60%" />
            <div className="grid grid-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} height={92} radius={14} />
              ))}
            </div>
            <LoadingBlock rows={6} />
          </div>
        }
      >
        {() =>
          report && (
            <>
              <FilterChips label={t('soil.selectField')} value={selectedId} onChange={setSelectedId} options={reports.map((r) => ({ value: r.id, label: r.fieldName }))} />

              <section className="grid grid-4">
                <StatCard icon={Mountain} label={t('soil.soilType')} value={tv(report.soilType)} hint={t('soil.cropLabel', { crop: tv(report.crop) })} tone="yellow" />
                <StatCard icon={FlaskConical} label={t('soil.metrics.ph')} value={report.ph} hint={levelHint('ph', report.ph, '6.5–7.5')} tone="green" />
                <StatCard icon={Droplets} label={t('soil.moisture')} value={`${report.moisture}%`} hint={levelHint('moisture', report.moisture, '25–40%')} tone="blue" />
                <StatCard icon={Thermometer} label={t('soil.temperature')} value={`${report.soilTemperature}°C`} hint={t('soil.testedOn', { date: formatDate(report.lastTested) })} tone="neutral" />
              </section>

              <section className="grid grid-main-side">
                <Card title={t('soil.npkTitle')} subtitle={t('soil.npkHint')} icon={FlaskConical}>
                  <div className="stack" style={{ gap: 'var(--space-6)' }}>
                    <LevelMeter metric="nitrogen" value={report.nitrogen} />
                    <LevelMeter metric="phosphorus" value={report.phosphorus} />
                    <LevelMeter metric="potassium" value={report.potassium} />
                    <LevelMeter metric="ph" value={report.ph} />
                  </div>
                </Card>

                <Card title={t('soil.health')} subtitle={report.fieldName} icon={Layers}>
                  <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
                    <ScoreRing score={score} tone={scoreInfo.variant} label={t('soil.healthScore')} />
                    <Badge variant={scoreInfo.variant}>{t(scoreInfo.labelKey)}</Badge>
                    <p className="text-sm muted">{t('soil.indicatorsOptimal', { count: INDICATORS.length - issues.length, total: INDICATORS.length })}</p>
                  </div>
                  <div className="detail-panel" style={{ marginTop: 'var(--space-5)' }}>
                    <p className="text-sm fw-600">{tv(report.soilType)}</p>
                    <p className="text-sm muted" style={{ marginTop: 4 }}>
                      {t(`soil.types.${report.soilType}`, { defaultValue: t('soil.types.unknown') })}
                    </p>
                  </div>
                  {issues.length > 0 && (
                    <div style={{ marginTop: 'var(--space-4)' }}>
                      <p className="text-sm fw-600" style={{ marginBottom: 8 }}>
                        {t('soil.needsAttention')}
                      </p>
                      <div className="row wrap" style={{ gap: 6 }}>
                        {issues.map(({ key, level }) => (
                          <Badge key={key} variant={LEVEL_VARIANT[level]}>
                            {t(SOIL_RANGES[key].labelKey)}: {tv(level)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              </section>

              <section className="grid grid-2">
                <Card title={t('soil.moistureTrend')} subtitle={t('soil.moistureTrendHint')} icon={Droplets}>
                  <MoistureTrendChart data={report.moistureHistory ?? []} optimalMin={SOIL_RANGES.moisture.min} optimalMax={SOIL_RANGES.moisture.max} />
                </Card>

                <Card title={t('soil.indicators')} subtitle={t('soil.reportDate', { date: formatDate(report.lastTested) })} icon={CalendarDays}>
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>{t('soil.indicator')}</th>
                          <th className="num">{t('soil.value')}</th>
                          <th className="num">{t('soil.optimal')}</th>
                          <th>{t('common.status')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {INDICATORS.map((key) => {
                          const range = SOIL_RANGES[key];
                          const level = getLevel(key, report[key]);
                          return (
                            <tr key={key}>
                              <td>{t(range.labelKey)}</td>
                              <td className="num fw-600 ltr">
                                {report[key]} {range.unit}
                              </td>
                              <td className="num muted ltr">
                                {range.min}–{range.max}
                              </td>
                              <td>
                                <Badge variant={LEVEL_VARIANT[level]}>{tv(level)}</Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </section>

              <Card title={t('soil.allFields')} subtitle={t('soil.allFieldsHint')} icon={Layers}>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t('irrigation.field')}</th>
                        <th>{t('market.crop')}</th>
                        <th>{t('soil.soilType')}</th>
                        <th className="num">pH</th>
                        <th className="num">{t('soil.moisture')}</th>
                        <th className="num">N / P / K (kg/ha)</th>
                        <th>{t('soil.health')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.map((r) => {
                        const s = soilHealthScore(r);
                        const info = scoreLabel(s);
                        return (
                          <tr
                            key={r.id}
                            className={`is-clickable ${r.id === selectedId ? 'is-selected' : ''}`}
                            onClick={() => setSelectedId(r.id)}
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && setSelectedId(r.id)}
                          >
                            <td className="fw-600">{r.fieldName}</td>
                            <td>{tv(r.crop)}</td>
                            <td>{tv(r.soilType)}</td>
                            <td className="num">{r.ph}</td>
                            <td className="num">{r.moisture}%</td>
                            <td className="num ltr">
                              {r.nitrogen} / {r.phosphorus} / {r.potassium}
                            </td>
                            <td>
                              <Badge variant={info.variant}>
                                {s} · {t(info.labelKey)}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )
        }
      </DataState>
    </div>
  );
}
