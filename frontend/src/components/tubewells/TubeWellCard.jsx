import { useTranslation } from 'react-i18next';
import { Clock, Droplets, MapPin, Pencil, ShieldCheck, TriangleExclamationPoint, Zap } from 'lucide-react';
import { Badge, Button } from '../ui';
import { formatDate, formatPKR, formatTime, tv } from '../../utils/format';
import './tubewells.css';

/**
 * Tube well summary card (owner "My Tube Wells").
 * Shows a verification banner when an admin registered/assigned the well and the owner
 * still has to confirm it.
 */
export function TubeWellCard({ tubeWell: tw, onEdit, onVerify, verifying, requestCount }) {
  const { t } = useTranslation();
  const pending = tw.ownershipStatus === 'pending_verification';
  return (
    <article className={`tw-card ${!tw.isActive ? 'tw-card--inactive' : ''}`}>
      <header className="tw-card__header">
        <span className="tw-card__icon" aria-hidden="true">
          <Droplets size={20} />
        </span>
        <div className="min-w-0" style={{ flex: 1 }}>
          <p className="text-xs muted ltr">{tw.id}</p>
          <h3 className="tw-card__title">{tw.name}</h3>
        </div>
        <Badge value={tw.availability} dot />
      </header>

      {pending && (
        <div className="tw-card__verify">
          <TriangleExclamationPoint size={16} aria-hidden="true" />
          <div>
            <p className="fw-600 text-sm">{t('tubeWell.verifyBannerTitle')}</p>
            <p className="text-xs">{t('tubeWell.verifyBannerText', { name: tw.registeredBy?.name, date: formatDate(tw.registeredAt) })}</p>
          </div>
          {onVerify && (
            <Button size="sm" icon={ShieldCheck} onClick={() => onVerify(tw)} loading={verifying}>
              {t('tubeWell.confirmOwnership')}
            </Button>
          )}
        </div>
      )}
      {!tw.isActive && <p className="form-hint-warning">{t('tubeWell.deactivatedNote')}</p>}

      <ul className="tw-card__facts">
        <li>
          <MapPin size={14} aria-hidden="true" /> {tw.address}
        </li>
        <li>
          <Clock size={14} aria-hidden="true" /> {formatTime(tw.operatingHours.open)} – {formatTime(tw.operatingHours.close)}
        </li>
        <li>
          <Zap size={14} aria-hidden="true" /> {tv(tw.powerSource)} · {tw.pricePerHour ? t('tubeWell.perHour', { price: formatPKR(tw.pricePerHour) }) : t('tubeWell.priceOnRequest')}
        </li>
      </ul>

      <div className="row wrap" style={{ gap: 6 }}>
        <Badge value={tw.operationalStatus} />
        <Badge variant="blue">
          {t('tubeWell.water')}: {tv(tw.waterAvailability)}
        </Badge>
        {!pending && (
          <Badge variant="green">
            <ShieldCheck size={12} aria-hidden="true" /> {t('tubeWell.verified')}
          </Badge>
        )}
        {requestCount !== undefined && <Badge variant="neutral">{t('tubeWell.requestCount', { count: requestCount })}</Badge>}
      </div>

      {onEdit && (
        <footer className="tw-card__footer">
          <Button variant="secondary" size="sm" icon={Pencil} onClick={() => onEdit(tw)}>
            {t('common.edit')}
          </Button>
        </footer>
      )}
    </article>
  );
}
