import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Droplets, Save } from 'lucide-react';
import { Badge, Button, FormField, SegmentedControl, SelectInput, errorMessage } from '../ui';
import { useToast } from '../../context/ToastContext';
import { tubeWellService } from '../../api/tubeWellService';
import { OPERATIONAL_STATUSES, TUBEWELL_AVAILABILITY, WATER_LEVELS } from '../../utils/constants';
import { tv } from '../../utils/format';
import './tubewells.css';

const toForm = (tw) => ({
  availability: tw.availability,
  operationalStatus: tw.operationalStatus,
  waterAvailability: tw.waterAvailability,
  open: tw.operatingHours?.open ?? '06:00',
  close: tw.operatingHours?.close ?? '20:00',
  pricePerHour: tw.pricePerHour ?? '',
});

/**
 * Quick availability controls for one tube well (owner page, admin "on behalf" editing).
 * Saving updates the shared data, so the farmer map changes immediately.
 */
export function AvailabilityEditor({ tubeWell: tw }) {
  const { t } = useTranslation();
  const toast = useToast();
  // Compare by content: background refreshes give us a new object with the same data, and
  // that must NOT wipe what the user is currently editing.
  const initialKey = JSON.stringify(toForm(tw));
  const initial = useMemo(() => JSON.parse(initialKey), [initialKey]);
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setValues(initial), [initial]);

  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e?.target ? e.target.value : e }));

  const save = async () => {
    if (values.close <= values.open) {
      setError(t('validation.closeAfterOpen'));
      return;
    }
    setError('');
    setSaving(true);
    try {
      await tubeWellService.updateAvailability(tw.id, {
        availability: values.availability,
        operationalStatus: values.operationalStatus,
        waterAvailability: values.waterAvailability,
        operatingHours: { open: values.open, close: values.close },
        pricePerHour: values.pricePerHour === '' ? null : Number(values.pricePerHour),
      });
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
          <Droplets size={18} aria-hidden="true" style={{ color: 'var(--cat-tubewell)' }} /> {tw.name}
        </h3>
        <div className="row wrap" style={{ gap: 6 }}>
          <Badge value={tw.availability} dot />
          {!tw.isActive && <Badge value="inactive">{t('tubeWell.deactivated')}</Badge>}
        </div>
        <p className="text-xs muted">{tw.address}</p>
      </div>

      <div className="stack">
        <SegmentedControl
          label={t('tubeWell.availability')}
          value={values.availability}
          onChange={set('availability')}
          options={TUBEWELL_AVAILABILITY.map((a) => ({ value: a, label: tv(a) }))}
        />
        <div className="avail-card__fields">
          <FormField label={t('tubeWell.operationalStatus')}>
            {(p) => <SelectInput {...p} value={values.operationalStatus} onChange={set('operationalStatus')} options={OPERATIONAL_STATUSES} translate={tv} />}
          </FormField>
          <FormField label={t('tubeWell.waterAvailability')}>
            {(p) => <SelectInput {...p} value={values.waterAvailability} onChange={set('waterAvailability')} options={WATER_LEVELS} translate={tv} />}
          </FormField>
          <FormField label={t('tubeWell.opens')}>{(p) => <input {...p} className="input" type="time" value={values.open} onChange={set('open')} />}</FormField>
          <FormField label={t('tubeWell.closes')}>{(p) => <input {...p} className="input" type="time" value={values.close} onChange={set('close')} />}</FormField>
          <FormField label={t('tubeWell.pricePerHour')}>
            {(p) => <input {...p} className="input" type="number" min="0" step="50" value={values.pricePerHour} onChange={set('pricePerHour')} />}
          </FormField>
        </div>
        {error && <p className="field__error">{error}</p>}
      </div>

      <div className="avail-card__actions">
        <Button variant="secondary" size="sm" onClick={() => setValues(initial)} disabled={!dirty || saving}>
          {t('settings.discard')}
        </Button>
        <Button size="sm" icon={Save} onClick={save} loading={saving} disabled={!dirty}>
          {t('common.save')}
        </Button>
      </div>
    </article>
  );
}
