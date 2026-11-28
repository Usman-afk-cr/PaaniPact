import { useTranslation } from 'react-i18next';
import { Badge } from '../ui';
import { getLevel, LEVEL_VARIANT, SOIL_RANGES } from '../../utils/soil';
import { tv } from '../../utils/format';

/**
 * Horizontal meter showing a soil reading against its optimal range.
 * The shaded band is the optimal range; the marker is the current value.
 * The scale always runs low → high from left to right (also in Urdu).
 */
export function LevelMeter({ metric, value }) {
  const { t } = useTranslation();
  const range = SOIL_RANGES[metric];
  const span = range.scaleMax - range.scaleMin;
  const pct = (v) => `${Math.min(Math.max(((v - range.scaleMin) / span) * 100, 0), 100)}%`;
  const level = getLevel(metric, value);
  const label = t(range.labelKey);

  return (
    <div className="level-meter">
      <div className="level-meter__head">
        <span className="level-meter__label">{label}</span>
        <span className="level-meter__value ltr">
          {value} <small>{range.unit}</small>
        </span>
        <Badge variant={LEVEL_VARIANT[level]}>{tv(level)}</Badge>
      </div>
      <div className="level-meter__track" role="img" aria-label={`${label}: ${value} ${range.unit}, ${tv(level)}`}>
        <span className="level-meter__band" style={{ left: pct(range.min), width: `calc(${pct(range.max)} - ${pct(range.min)})` }} />
        <span className={`level-meter__marker level-meter__marker--${LEVEL_VARIANT[level]}`} style={{ left: pct(value) }} />
      </div>
      <div className="level-meter__scale">
        <span>{range.scaleMin}</span>
        <span>{t('soil.optimalRange', { min: range.min, max: range.max, unit: range.unit })}</span>
        <span>{range.scaleMax}</span>
      </div>
    </div>
  );
}
