import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Droplets, Save } from 'lucide-react';
import { Badge, Button, SegmentedControl, errorMessage } from '../ui';
import { useToast } from '../../context/ToastContext';
import { tubeWellService } from '../../api/tubeWellService';
import { TUBEWELL_AVAILABILITY } from '../../utils/constants';
import { tv } from '../../utils/format';
import './tubewells.css';

const getAvailability = (tw) =>
  tw.availability ?? (tw.isActive ? 'Available' : 'Unavailable');

/**
 * Availability control backed by dbo.Tubewells.IsActive.
 * Other operational fields are not stored by the current backend schema.
 */
export function AvailabilityEditor({ tubeWell: tw }) {
  const { t } = useTranslation();
  const toast = useToast();
  const initialAvailability = getAvailability(tw);

  const [availability, setAvailability] = useState(initialAvailability);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAvailability(getAvailability(tw));
  }, [tw.id, tw.availability, tw.isActive]);

  const dirty = availability !== initialAvailability;

  const save = async () => {
    setSaving(true);
    try {
      await tubeWellService.updateAvailability(tw.id, { availability });
      toast.success(t('owner.availabilitySaved', { name: tw.name }));
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="avail-card">
      <div className="stack-sm">
        <p className="text-xs muted ltr">{tw.id}</p>
        <h3 className="row" style={{ gap: 8 }}>
          <Droplets size={18} aria-hidden="true" style={{ color: 'var(--cat-tubewell)' }} />
          {tw.name}
        </h3>
        <div className="row wrap" style={{ gap: 6 }}>
          <Badge value={availability} dot />
          {!tw.isActive && <Badge value="inactive">{t('tubeWell.deactivated')}</Badge>}
        </div>
        <p className="text-xs muted">{tw.address}</p>
      </div>

      <div className="stack">
        <SegmentedControl
          label={t('tubeWell.availability')}
          value={availability}
          onChange={setAvailability}
          options={TUBEWELL_AVAILABILITY.map((a) => ({
            value: a,
            label: tv(a),
          }))}
        />
      </div>

      <div className="avail-card__actions">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setAvailability(initialAvailability)}
          disabled={!dirty || saving}
        >
          {t('settings.discard')}
        </Button>
        <Button
          size="sm"
          icon={Save}
          onClick={save}
          loading={saving}
          disabled={!dirty}
        >
          {t('common.save')}
        </Button>
      </div>
    </article>
  );
}
