import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react';
import { Badge, Button, Modal, ProgressBar } from '../ui';
import { StageStepper } from './StageStepper';
import { daysUntil, harvestLabel, healthTone } from './cropUtils';
import { formatDate, tv } from '../../utils/format';

/** Read-only detailed view of a crop. */
export function CropDetailsModal({ crop, onClose, onEdit }) {
  const { t } = useTranslation();
  if (!crop) return null;
  const daysSincePlanting = -daysUntil(crop.plantingDate);

  return (
    <Modal
      open={Boolean(crop)}
      onClose={onClose}
      title={`${tv(crop.name)}${crop.variety ? ` · ${crop.variety}` : ''}`}
      description={crop.field}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button icon={Pencil} onClick={() => onEdit(crop)}>
            {t('crops.edit')}
          </Button>
        </>
      }
    >
      <div className="stack">
        <div className="row wrap">
          <Badge value={crop.health} dot />
          <Badge variant="blue">{tv(crop.stage)}</Badge>
          <span className="text-sm muted">{harvestLabel(crop.expectedHarvest)}</span>
        </div>

        <div className="detail-panel">
          <p className="text-sm fw-600" style={{ marginBottom: 12 }}>
            {t('crops.timeline')}
          </p>
          <StageStepper stage={crop.stage} />
        </div>

        <ProgressBar value={crop.progress} tone={healthTone(crop.health)} label={t('crops.seasonProgress')} showValue />

        <dl className="kv">
          <div className="kv__item">
            <dt>{t('crops.area')}</dt>
            <dd>{t('format.acres', { value: crop.areaAcres })}</dd>
          </div>
          <div className="kv__item">
            <dt>{t('crops.daysSincePlanting')}</dt>
            <dd>{daysSincePlanting >= 0 ? t('format.days', { count: daysSincePlanting }) : t('crops.notPlanted')}</dd>
          </div>
          <div className="kv__item">
            <dt>{t('crops.form.plantingDate')}</dt>
            <dd>{formatDate(crop.plantingDate)}</dd>
          </div>
          <div className="kv__item">
            <dt>{t('crops.form.harvestDate')}</dt>
            <dd>{formatDate(crop.expectedHarvest)}</dd>
          </div>
        </dl>

        <div>
          <p className="text-sm fw-600">{t('crops.form.notes')}</p>
          <p className="text-sm muted" style={{ marginTop: 4 }}>
            {crop.notes || t('crops.noNotes')}
          </p>
        </div>
      </div>
    </Modal>
  );
}
