import { useTranslation } from 'react-i18next';
import { Activity, ShieldCheck } from 'lucide-react';
import { formatRelativeTime } from '../../utils/format';
import './activity.css';

/**
 * Builds the human-readable sentence for an activity entry, e.g.
 * "Ahmed Raza updated the availability of tube well TW-001 on behalf of Muhammad Ali."
 * Uses i18next "context": activity.<action>_onBehalf when someone acted for another person.
 */
export function useActivityText() {
  const { t } = useTranslation();
  return (entry) =>
    t(`activity.${entry.action}`, {
      context: entry.onBehalfOf ? 'onBehalf' : undefined,
      actor: entry.actor.name,
      target: entry.target?.name ?? '',
      owner: entry.onBehalfOf?.name ?? '',
    });
}

/** Compact list of recent actions (owner dashboard, admin overview). */
export function ActivityFeed({ entries, emptyText }) {
  const { t } = useTranslation();
  const text = useActivityText();
  if (!entries?.length) return <p className="muted text-sm">{emptyText ?? t('activity.empty')}</p>;
  return (
    <ul className="activity-feed">
      {entries.map((entry) => (
        <li key={entry.id} className="activity-feed__item">
          <span className={`activity-feed__icon activity-feed__icon--${entry.actor.role}`} aria-hidden="true">
            {entry.onBehalfOf ? <ShieldCheck size={14} /> : <Activity size={14} />}
          </span>
          <div className="min-w-0">
            <p className="activity-feed__text">{text(entry)}</p>
            <p className="activity-feed__time">
              {t(`roles.${entry.actor.role}`)} · {formatRelativeTime(entry.at)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
