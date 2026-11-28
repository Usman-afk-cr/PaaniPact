import { useTranslation } from 'react-i18next';
import { Bug, Check, CloudSun, Droplets, FlaskConical, Layers, RotateCcw, TrendingUp, Wheat } from 'lucide-react';
import { Badge, Button } from '../ui';
import { formatRelativeTime, localized, tv } from '../../utils/format';

export const CATEGORY_ICONS = {
  Irrigation: Droplets,
  Fertilizer: FlaskConical,
  'Pest & Disease': Bug,
  Weather: CloudSun,
  Harvest: Wheat,
  'Soil Health': Layers,
  Market: TrendingUp,
};

const CATEGORY_TONE = {
  Irrigation: 'blue',
  Weather: 'blue',
  Fertilizer: 'green',
  'Soil Health': 'green',
  'Pest & Disease': 'red',
  Harvest: 'yellow',
  Market: 'yellow',
};

/** Recommendation card. `compact` is used on the dashboard (no actions, smaller). */
export function RecommendationCard({ recommendation: rec, compact = false, onView, onToggleDone, busy }) {
  const { t } = useTranslation();
  const Icon = CATEGORY_ICONS[rec.category] || FlaskConical;
  const done = rec.status === 'done';

  return (
    <article className={`rec-card ${compact ? 'rec-card--compact' : ''} ${done ? 'rec-card--done' : ''} rec-card--${rec.priority.toLowerCase()}`}>
      <span className={`rec-card__icon tone--${CATEGORY_TONE[rec.category] || 'green'}`} aria-hidden="true">
        <Icon size={compact ? 18 : 20} />
      </span>
      <div className="rec-card__body">
        <div className="rec-card__top">
          <h3 className="rec-card__title">{localized(rec, 'title')}</h3>
          <Badge value={rec.priority} />
        </div>
        <p className="rec-card__summary">{localized(rec, 'summary')}</p>
        <div className="rec-card__meta">
          <span>{tv(rec.category)}</span>
          <span aria-hidden="true">·</span>
          <span>{rec.field}</span>
          {!compact && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(rec.createdAt)}</span>
            </>
          )}
          {done && <Badge variant="green">{t('recommendations.done')}</Badge>}
        </div>
        {!compact && (
          <div className="rec-card__actions">
            <Button variant="secondary" size="sm" onClick={() => onView(rec)}>
              {t('common.viewDetails')}
            </Button>
            <Button variant="ghost" size="sm" icon={done ? RotateCcw : Check} onClick={() => onToggleDone(rec)} loading={busy}>
              {done ? t('recommendations.reopen') : t('recommendations.markDone')}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
