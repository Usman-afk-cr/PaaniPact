import { useTranslation } from 'react-i18next';
import { Ban, Check, CheckCheck, Clock, Repeat, Send, X } from 'lucide-react';
import { Badge } from '../ui';
import { formatDateTime } from '../../utils/format';

const STATUS_ICON = {
  Pending: Send,
  Accepted: Check,
  Rejected: X,
  'Alternative Proposed': Repeat,
  Cancelled: Ban,
  Completed: CheckCheck,
};

/**
 * Horizontal progress: Submitted → Owner response → Water supplied.
 * Shows at a glance where a request stands.
 */
export function RequestProgress({ status }) {
  const { t } = useTranslation();
  const responded = status !== 'Pending';
  const stepTwoFailed = status === 'Rejected' || status === 'Cancelled';
  const steps = [
    { key: 'submitted', state: 'done' },
    { key: 'response', state: stepTwoFailed ? 'failed' : responded ? (status === 'Alternative Proposed' ? 'current' : 'done') : 'current' },
    { key: 'supplied', state: status === 'Completed' ? 'done' : status === 'Accepted' ? 'current' : stepTwoFailed ? 'skipped' : 'upcoming' },
  ];
  return (
    <ol className="req-progress" aria-label={t('requests.progressLabel')}>
      {steps.map((step) => (
        <li key={step.key} className={`req-progress__step req-progress__step--${step.state}`}>
          <span className="req-progress__dot" aria-hidden="true">
            {step.state === 'done' ? <Check size={13} /> : step.state === 'failed' ? <X size={13} /> : <Clock size={12} />}
          </span>
          <span className="req-progress__label">{t(`requests.progress.${step.key}`)}</span>
        </li>
      ))}
    </ol>
  );
}

/** Vertical history: every status change, who made it (and on whose behalf), when, and any note. */
export function RequestTimeline({ history = [] }) {
  const { t } = useTranslation();
  return (
    <ol className="timeline">
      {[...history].reverse().map((entry, index) => {
        const Icon = STATUS_ICON[entry.status] ?? Clock;
        return (
          <li key={`${entry.at}-${index}`} className={`timeline__item timeline__item--${entry.status.replace(/\s+/g, '-').toLowerCase()}`}>
            <span className="timeline__icon" aria-hidden="true">
              <Icon size={14} />
            </span>
            <div className="timeline__body">
              <div className="row wrap" style={{ gap: 6 }}>
                <Badge value={entry.status} />
                <span className="text-xs muted">{formatDateTime(entry.at)}</span>
              </div>
              <p className="timeline__actor">
                {entry.onBehalfOf
                  ? t('requests.byOnBehalf', { name: entry.by.name, role: t(`roles.${entry.by.role}`), behalf: entry.onBehalfOf.name })
                  : t('requests.by', { name: entry.by.name, role: t(`roles.${entry.by.role}`) })}
              </p>
              {entry.note && <p className="timeline__note" dir="auto">“{entry.note}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
