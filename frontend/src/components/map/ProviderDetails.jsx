import { useTranslation } from 'react-i18next';
import { Clock, Copy, ExternalLink, Gauge, MapPin, Navigation, Phone, Send, ShieldCheck, Star, TriangleExclamationPoint, User, X, Zap } from 'lucide-react';
import { Badge, Button } from '../ui';
import { CATEGORY_BY_KEY, categoryColor, categoryLabelKey } from './serviceCategories';
import { formatDistance } from '../../utils/geo';
import { formatPKR, formatTime, isolate, tv } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import { isRequestable } from '../../api/tubeWellService';

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="info-row">
      <Icon size={16} aria-hidden="true" />
      <div>
        <p className="info-row__label">{label}</p>
        <p className="info-row__value">{children}</p>
      </div>
    </div>
  );
}

function Chips({ items }) {
  return (
    <div className="row wrap" style={{ gap: 6 }}>
      {items.map((item) => (
        <Badge key={item} variant="neutral">
          {item}
        </Badge>
      ))}
    </div>
  );
}

/** Tube well details – the core of PaaniPact. */
function TubeWellDetails({ tw }) {
  const { t } = useTranslation();
  return (
    <>
      <dl className="kv">
        <div className="kv__item">
          <dt>{t('tubeWell.waterAvailability')}</dt>
          <dd>
            <Badge value={tw.waterAvailability} />
          </dd>
        </div>
        <div className="kv__item">
          <dt>{t('tubeWell.operationalStatus')}</dt>
          <dd>
            <Badge value={tw.operationalStatus} />
          </dd>
        </div>
        <div className="kv__item">
          <dt>{t('tubeWell.rate')}</dt>
          <dd>{tw.pricePerHour ? t('tubeWell.perHour', { price: formatPKR(tw.pricePerHour) }) : t('tubeWell.priceOnRequest')}</dd>
        </div>
        <div className="kv__item">
          <dt>{t('tubeWell.capacity')}</dt>
          <dd>{tw.flowRateCusec ? t('tubeWell.cusec', { value: tw.flowRateCusec }) : '—'}</dd>
        </div>
        <div className="kv__item">
          <dt>{t('tubeWell.powerSource')}</dt>
          <dd>{tv(tw.powerSource)}</dd>
        </div>
        <div className="kv__item">
          <dt>{t('tubeWell.depth')}</dt>
          <dd>{tw.depthFt ? t('tubeWell.feet', { value: tw.depthFt }) : '—'}</dd>
        </div>
      </dl>
      {tw.notes && (
        <div>
          <p className="details-subtitle">{t('tubeWell.additionalInfo')}</p>
          <p className="text-sm">{tw.notes}</p>
        </div>
      )}
      <p className="text-xs muted">
        <span className="ltr">{tw.id}</span> · {t('tubeWell.registeredBy', { name: tw.registeredBy?.name, role: t(`roles.${tw.registeredBy?.role}`) })}
      </p>
    </>
  );
}

/** Category-specific details for shops, machinery, water sources and farmers (business data as provided). */
function ProviderExtras({ provider }) {
  const { t } = useTranslation();
  const d = provider.details || {};
  switch (provider.category) {
    case 'water':
      return (
        <dl className="kv">
          <div className="kv__item">
            <dt>{t('map.sourceType')}</dt>
            <dd>{d.sourceType}</dd>
          </div>
          <div className="kv__item">
            <dt>{t('map.access')}</dt>
            <dd>{d.access}</dd>
          </div>
          <div className="kv__item">
            <dt>{t('map.waterQuality')}</dt>
            <dd>{d.waterQuality}</dd>
          </div>
          <div className="kv__item">
            <dt>{t('map.turnSchedule')}</dt>
            <dd>{d.turnSchedule}</dd>
          </div>
        </dl>
      );
    case 'equipment':
      return (
        <div>
          <p className="details-subtitle">{t('map.machinery')}</p>
          <ul className="equipment-list">
            {d.equipment?.map((item) => (
              <li key={item.name}>
                <span>{item.name}</span>
                <span className="fw-600 ltr">{item.rate}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs muted" style={{ marginTop: 8 }}>
            {d.operatorIncluded ? t('map.operatorIncluded') : t('map.operatorNotIncluded')}
          </p>
        </div>
      );
    case 'farmer':
      return (
        <>
          <dl className="kv">
            <div className="kv__item">
              <dt>{t('fields.farmSize')}</dt>
              <dd>{t('format.acres', { value: d.farmSizeAcres })}</dd>
            </div>
            <div className="kv__item">
              <dt>{t('nav.crops')}</dt>
              <dd>{d.crops?.map(tv).join('، ')}</dd>
            </div>
          </dl>
          <div>
            <p className="details-subtitle">{t('map.openTo')}</p>
            <Chips items={d.openTo ?? []} />
          </div>
          <p className="privacy-note">
            <ShieldCheck size={14} aria-hidden="true" /> {t('map.approximateNote')}
          </p>
        </>
      );
    default:
      return (
        <>
          <div>
            <p className="details-subtitle">{t('map.products')}</p>
            <Chips items={d.products ?? []} />
          </div>
          <p className="text-sm">
            {t('map.delivery')}: <strong>{d.delivery ? t('common.yes') : t('common.no')}</strong>
          </p>
        </>
      );
  }
}

/** Side panel with full information about the selected provider or tube well. */
export function ProviderDetails({ provider, isMock, onClose, onRequest, canRequest }) {
  const { t } = useTranslation();
  const toast = useToast();
  const Icon = CATEGORY_BY_KEY[provider.category]?.icon;
  const tw = provider.tubeWell;
  const isFarmer = provider.category === 'farmer';
  const requestable = tw && isRequestable(tw);

  const contact = () => {
    if (isMock) {
      toast.info(t('map.callingDisabled', { phone: isolate(provider.phone) }));
      return;
    }
    window.location.href = `tel:${provider.phone.replace(/-/g, '')}`;
  };

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(provider.phone);
      toast.success(t('map.numberCopied'));
    } catch {
      toast.error(t('map.copyFailed'));
    }
  };

  const directionsUrl = `https://www.openstreetmap.org/?mlat=${provider.lat}&mlon=${provider.lng}#map=16/${provider.lat}/${provider.lng}`;

  return (
    <article className="provider-details" style={{ '--pin-color': categoryColor(provider.category) }} aria-label={provider.name}>
      <header className="provider-details__header">
        <span className="provider-details__icon" aria-hidden="true">
          {Icon && <Icon size={20} />}
        </span>
        <div className="min-w-0" style={{ flex: 1 }}>
          <p className="provider-details__category">{t(categoryLabelKey(provider.category))}</p>
          <h2 className="provider-details__name">{provider.name}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={t('common.close')}>
          <X size={18} />
        </button>
      </header>

      <div className="provider-details__body">
        <div className="row wrap" style={{ gap: 6 }}>
          <Badge value={provider.availability} dot />
          {provider.verified ? (
            <Badge variant="green">
              <ShieldCheck size={12} aria-hidden="true" /> {tw ? t('tubeWell.verifiedOwner') : t('map.verified')}
            </Badge>
          ) : (
            <Badge variant="yellow">
              <TriangleExclamationPoint size={12} aria-hidden="true" /> {tw ? t('tubeWell.ownershipPending') : t('map.unverifiedSample')}
            </Badge>
          )}
          {provider.rating && (
            <Badge variant="neutral">
              <Star size={12} aria-hidden="true" /> {provider.rating}
            </Badge>
          )}
        </div>

        {!tw && <p className="text-sm muted">{provider.description}</p>}

        <div className="info-grid">
          {tw && (
            <InfoRow icon={User} label={t('tubeWell.owner')}>
              {tw.ownerName}
            </InfoRow>
          )}
          <InfoRow icon={MapPin} label={t('map.location')}>
            {provider.address}
          </InfoRow>
          <InfoRow icon={Navigation} label={t('map.distance')}>
            {isFarmer ? '~' : ''}
            {formatDistance(provider.distance)}
          </InfoRow>
          <InfoRow icon={Clock} label={t('map.hours')}>
            {tw ? `${formatTime(tw.operatingHours.open)} – ${formatTime(tw.operatingHours.close)}` : provider.hours}
          </InfoRow>
          <InfoRow icon={Phone} label={t('map.contact')}>
            <span className="ltr">{provider.phone}</span>
            {isMock && <span className="text-xs muted"> ({t('map.placeholder')})</span>}
          </InfoRow>
          {tw && (
            <InfoRow icon={tw.powerSource === 'Solar' ? Zap : Gauge} label={t('tubeWell.waterAvailability')}>
              {tv(tw.waterAvailability)}
            </InfoRow>
          )}
        </div>

        {tw ? <TubeWellDetails tw={tw} /> : <ProviderExtras provider={provider} />}

        {tw && !requestable && <p className="form-hint-warning">{t('tubeWell.notRequestable')}</p>}
      </div>

      <footer className="provider-details__footer">
        {tw && canRequest && (
          <Button icon={Send} onClick={() => onRequest(provider)} disabled={!requestable}>
            {t('requests.requestAccess')}
          </Button>
        )}
        <Button variant={tw && canRequest ? 'secondary' : 'primary'} icon={Phone} onClick={contact}>
          {isFarmer ? t('map.connect') : t('map.contactButton')}
        </Button>
        <button type="button" className="icon-btn" onClick={copyNumber} aria-label={t('map.copyNumber')} title={t('map.copyNumber')}>
          <Copy size={17} />
        </button>
        {!isFarmer && (
          <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label={t('map.openOsm')} title={t('map.openOsm')}>
            <ExternalLink size={17} />
          </a>
        )}
      </footer>
    </article>
  );
}
