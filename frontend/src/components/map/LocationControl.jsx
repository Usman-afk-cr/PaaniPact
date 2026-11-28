import { useTranslation } from 'react-i18next';
import { Crosshair, LoaderCircle, LocateFixed, MapPin, ShieldCheck } from 'lucide-react';
import { PRESET_LOCATIONS } from '../../utils/constants';
import { tv } from '../../utils/format';

/**
 * Lets the farmer set "where am I": GPS (only on click), a preset district, their registered
 * farm, or a point on the map. Location never leaves the device in this prototype.
 */
export function LocationControl({ center, geo, onUseGps, onPreset, onUseFarm, hasFarm, pickMode, onTogglePick, sharesApproximate }) {
  const { t } = useTranslation();
  const presetValue = PRESET_LOCATIONS.find((p) => p.name === center.label)?.name ?? '';
  const label = center.source === 'gps' ? t('nearby.currentLocation') : center.source === 'farm' ? t('nearby.myFarm') : center.source === 'pick' ? t('nearby.pickedPoint') : tv(center.label);

  return (
    <div className="location-control">
      <div className="location-control__current">
        <span className={`location-control__dot ${center.source === 'gps' ? 'is-gps' : ''}`} aria-hidden="true">
          <MapPin size={15} />
        </span>
        <div className="min-w-0">
          <p className="location-control__label">{label}</p>
          <p className="location-control__source">{t(`nearby.source.${center.source}`)}</p>
        </div>
      </div>

      <div className="location-control__actions">
        <button type="button" className="btn btn--secondary btn--sm" onClick={onUseGps} disabled={geo.status === 'locating'}>
          {geo.status === 'locating' ? <LoaderCircle size={14} className="spin" aria-hidden="true" /> : <LocateFixed size={14} aria-hidden="true" />}
          {geo.status === 'locating' ? t('nearby.locating') : t('nearby.useMyLocation')}
        </button>
        <button type="button" className={`btn btn--sm ${pickMode ? 'btn--primary' : 'btn--secondary'}`} onClick={onTogglePick} aria-pressed={pickMode}>
          <Crosshair size={14} aria-hidden="true" /> {pickMode ? t('nearby.clickMap') : t('nearby.pickOnMap')}
        </button>
      </div>
      {hasFarm && center.source !== 'farm' && (
        <button type="button" className="link-btn" onClick={onUseFarm}>
          {t('nearby.backToFarm')}
        </button>
      )}

      <select className="input" aria-label={t('nearby.chooseArea')} value={presetValue} onChange={(e) => onPreset(e.target.value)}>
        <option value="" disabled>
          {t('nearby.chooseDistrict')}
        </option>
        {PRESET_LOCATIONS.map((p) => (
          <option key={p.name} value={p.name}>
            {tv(p.name)}
          </option>
        ))}
      </select>

      {geo.error && (
        <p className="location-control__error" role="alert">
          {t(geo.status === 'denied' ? 'nearby.geoDenied' : 'nearby.geoError')}
        </p>
      )}

      <p className="privacy-note">
        <ShieldCheck size={14} aria-hidden="true" />
        <span>
          {t('nearby.privacy')}
          {sharesApproximate && ` ${t('nearby.privacyShared')}`}
        </span>
      </p>
    </div>
  );
}
