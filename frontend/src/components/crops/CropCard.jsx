import { useTranslation } from 'react-i18next';
import { CalendarDays, Eye, MapPin, Pencil, Ruler, Trash } from 'lucide-react';
import { Badge, IconButton, ProgressBar } from '../ui';
import { formatDate, tv } from '../../utils/format';
import { harvestLabel, healthTone } from './cropUtils';
import { StageStepper } from './StageStepper';

/** Crop summary card with growth stage, health and actions. */
export function CropCard({ crop, onView, onEdit, onDelete }) {
  const { t } = useTranslation();
  const name = tv(crop.name);
  return (
    <article className="crop-card">
      <header className="crop-card__header">
        <div className="crop-card__title-wrap">
          <span className="crop-card__avatar" aria-hidden="true">
            {name.charAt(0)}
          </span>
          <div className="min-w-0">
            <h3 className="crop-card__title">{name}</h3>
            <p className="crop-card__variety">{crop.variety || t('crops.noVariety')}</p>
          </div>
        </div>
        <Badge value={crop.health} dot />
      </header>

      <ul className="crop-card__meta">
        <li>
          <MapPin size={14} aria-hidden="true" /> {crop.field}
        </li>
        <li>
          <Ruler size={14} aria-hidden="true" /> {t('format.acres', { value: crop.areaAcres })}
        </li>
        <li>
          <CalendarDays size={14} aria-hidden="true" /> {t('crops.plantedOn', { date: formatDate(crop.plantingDate) })}
        </li>
      </ul>

      <div className="crop-card__stage">
        <div className="row-between text-sm">
          <span>
            {t('crops.stage')}: <strong>{tv(crop.stage)}</strong>
          </span>
          <span className="muted text-xs">{harvestLabel(crop.expectedHarvest)}</span>
        </div>
        <StageStepper stage={crop.stage} compact />
        <ProgressBar value={crop.progress} tone={healthTone(crop.health)} label={t('crops.seasonProgress')} showValue size="sm" />
      </div>

      <footer className="crop-card__actions">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => onView(crop)}>
          <Eye size={15} aria-hidden="true" /> {t('common.viewDetails')}
        </button>
        <div className="row" style={{ gap: 2 }}>
          <IconButton icon={Pencil} label={t('crops.editNamed', { name })} onClick={() => onEdit(crop)} />
          <IconButton icon={Trash} label={t('crops.deleteNamed', { name })} className="icon-btn--danger" onClick={() => onDelete(crop)} />
        </div>
      </footer>
    </article>
  );
}
