import { useTranslation } from 'react-i18next';
import { CalendarDays, Clock, Droplets, EyeOff, MapPin, MessageSquare, Navigation, Phone, Repeat, User } from 'lucide-react';
import { Badge } from '../ui';
import { RequestProgress, RequestTimeline } from './RequestTimeline';
import { RequestActions } from './RequestActions';
import { useToast } from '../../context/ToastContext';
import { env } from '../../config/env';
import { formatDate, formatDateTime, formatTime, isolate } from '../../utils/format';
import { formatDistance } from '../../utils/geo';
import './requests.css';

function Item({ icon: Icon, label, children }) {
  return (
    <div className="info-row">
      <Icon size={16} aria-hidden="true" />
      <div className="min-w-0">
        <p className="info-row__label">{label}</p>
        <div className="info-row__value" dir="auto">{children}</div>
      </div>
    </div>
  );
}

/**
 * Full view of one request, used by all roles:
 * schedule, farmer/tube well info, owner response, progress, history timeline and actions.
 * `viewer` decides which side's contact details are shown.
 */
export function RequestDetails({ request: r, viewer, onChanged }) {
  const { t } = useTranslation();
  const toast = useToast();
  const proposal = r.status === 'Alternative Proposed' ? r.ownerResponse : null;

  const contact = (phone) => (env.useMock ? toast.info(t('map.callingDisabled', { phone: isolate(phone) })) : (window.location.href = `tel:${phone.replace(/-/g, '')}`));

  return (
    <div className="req-details">
      <div className="req-details__head">
        <div>
          <p className="text-xs muted ltr">{r.id}</p>
          <h3 className="req-details__title">{r.tubeWellName}</h3>
          <p className="text-sm muted">{t('requests.submittedOn', { date: formatDateTime(r.createdAt) })}</p>
        </div>
        <Badge value={r.status} dot />
      </div>

      <RequestProgress status={r.status} />

      {proposal && (
        <div className="proposal-box">
          <Repeat size={18} aria-hidden="true" />
          <div>
            <p className="fw-600">{t('requests.proposalTitle')}</p>
            <p className="text-sm">
              {formatDate(proposal.proposedDate)} · {formatTime(proposal.proposedTime)}
            </p>
            {proposal.message && <p className="text-sm muted" dir="auto">“{proposal.message}”</p>}
          </div>
        </div>
      )}

      <div className="info-grid">
        <Item icon={CalendarDays} label={t('requests.date')}>
          {formatDate(r.requestedDate)}
        </Item>
        <Item icon={Clock} label={t('requests.timeDuration')}>
          {formatTime(r.requestedTime)} · {t('format.hours', { count: r.durationHours })}
        </Item>
        <Item icon={Droplets} label={t('requests.waterRequirement')}>
          {t('requests.acresToIrrigate', { value: r.waterRequirementAcres })}
        </Item>
        <Item icon={Navigation} label={t('requests.distance')}>
          {r.distanceKm !== null && r.distanceKm !== undefined ? formatDistance(r.distanceKm) : '—'}
        </Item>
      </div>

      <div className="req-details__parties">
        {viewer !== 'farmer' && (
          <section className="party">
            <p className="details-subtitle">{t('requests.farmer')}</p>
            <Item icon={User} label={t('fields.fullName')}>
              {r.farmerName}
            </Item>
            <Item icon={Phone} label={t('requests.contact')}>
              <span className="ltr">{r.farmerPhone}</span>
              {r.contactHidden ? (
                <p className="text-xs muted">
                  <EyeOff size={12} aria-hidden="true" /> {t('requests.contactHidden')}
                </p>
              ) : (
                <button type="button" className="link-btn" onClick={() => contact(r.farmerPhone)}>
                  {t('map.contactButton')}
                </button>
              )}
            </Item>
            <Item icon={MapPin} label={t('requests.farmLocation')}>
              {r.farmLocation?.label ?? '—'}
            </Item>
          </section>
        )}
        {viewer !== 'owner' && (
          <section className="party">
            <p className="details-subtitle">{t('requests.tubeWell')}</p>
            <Item icon={Droplets} label={t('requests.tubeWell')}>
              {r.tubeWellName} <span className="text-xs muted ltr">({r.tubeWellId})</span>
            </Item>
            <Item icon={User} label={t('tubeWell.owner')}>
              {r.ownerName}
            </Item>
          </section>
        )}
      </div>

      {r.message && (
        <Item icon={MessageSquare} label={t('requests.farmerMessage')}>
          “{r.message}”
        </Item>
      )}
      {r.ownerResponse?.message && !proposal && (
        <Item icon={MessageSquare} label={t('requests.ownerResponse')}>
          “{r.ownerResponse.message}”
        </Item>
      )}

      <RequestActions request={r} onChanged={onChanged} />

      <div>
        <p className="details-subtitle">{t('requests.history')}</p>
        <RequestTimeline history={r.history} />
      </div>
    </div>
  );
}
