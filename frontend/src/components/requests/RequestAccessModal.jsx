import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Droplets, MapPin, Send } from 'lucide-react';
import { Button, FormField, Modal, errorMessage } from '../ui';
import { useForm } from '../../hooks/useForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { requestService } from '../../api/requestService';
import { dateNotBefore, maxLength, maxNumber, minNumber, required } from '../../utils/validators';
import { formatPKR, formatTime, isoDateFromToday, todayIso } from '../../utils/format';
import { distanceKm, formatDistance } from '../../utils/geo';

const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Farmer → tube well owner: request water access.
 * Creates a request with status "Pending"; the owner sees it immediately in Incoming Requests.
 */
export function RequestAccessModal({ tubeWell, onClose, onCreated }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const open = Boolean(tubeWell);

  const initialValues = useMemo(
    () => ({ requestedDate: isoDateFromToday(1), requestedTime: tubeWell?.operatingHours?.open ?? '06:00', durationHours: 2, waterRequirementAcres: '', message: '' }),
    [tubeWell],
  );

  const rules = useMemo(() => {
    const hours = tubeWell?.operatingHours;
    // The requested time (and its duration) must fit inside the well's operating hours.
    const withinHours = (value, values) => {
      if (!value || !hours) return undefined;
      const start = toMinutes(value);
      const end = start + Number(values.durationHours || 0) * 60;
      return start < toMinutes(hours.open) || end > toMinutes(hours.close)
        ? { key: 'validation.withinHours', values: { open: formatTime(hours.open), close: formatTime(hours.close) } }
        : undefined;
    };
    return {
      requestedDate: [required(), dateNotBefore(todayIso())],
      requestedTime: [required(), withinHours],
      durationHours: [required(), minNumber(1), maxNumber(12)],
      waterRequirementAcres: [required(), minNumber(0.5), maxNumber(1000)],
      message: [maxLength(300)],
    };
  }, [tubeWell]);

  const { values, errors, submitting, handleChange, handleSubmit, reset } = useForm(initialValues, rules);

  useEffect(() => {
    if (open) reset(initialValues);
  }, [open, initialValues, reset]);

  if (!tubeWell) return null;

  const distance = user?.farmLocation ? distanceKm(user.farmLocation, tubeWell) : null;
  const estimate = tubeWell.pricePerHour ? tubeWell.pricePerHour * Number(values.durationHours || 0) : null;

  const submit = handleSubmit(async (formValues) => {
    try {
      const request = await requestService.create({ ...formValues, tubeWellId: tubeWell.id });
      toast.success(t('requests.submitted', { id: request.id }));
      onCreated(request);
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('requests.formTitle')}
      description={t('requests.formDescription')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="request-form" loading={submitting} icon={Send}>
            {t('requests.submit')}
          </Button>
        </>
      }
    >
      <form id="request-form" className="form-grid" onSubmit={submit} noValidate>
        <div className="selected-well field--full">
          <span className="selected-well__icon" aria-hidden="true">
            <Droplets size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-xs muted">{t('requests.selectedWell')}</p>
            <p className="fw-600">{tubeWell.name}</p>
            <p className="text-xs muted">
              <span className="ltr">{tubeWell.id}</span> · {tubeWell.ownerName} · {formatTime(tubeWell.operatingHours.open)} – {formatTime(tubeWell.operatingHours.close)}
            </p>
          </div>
        </div>

        <FormField label={t('requests.date')} required error={errors.requestedDate}>
          {(p) => <input {...p} className="input" type="date" min={todayIso()} name="requestedDate" value={values.requestedDate} onChange={handleChange} />}
        </FormField>
        <FormField label={t('requests.time')} required error={errors.requestedTime}>
          {(p) => <input {...p} className="input" type="time" name="requestedTime" value={values.requestedTime} onChange={handleChange} />}
        </FormField>
        <FormField label={t('requests.duration')} required error={errors.durationHours} hint={t('requests.durationHint')}>
          {(p) => <input {...p} className="input" type="number" min="1" max="12" step="1" name="durationHours" value={values.durationHours} onChange={handleChange} />}
        </FormField>
        <FormField label={t('requests.waterRequirement')} required error={errors.waterRequirementAcres} hint={t('requests.waterRequirementHint')}>
          {(p) => <input {...p} className="input" type="number" min="0" step="0.5" name="waterRequirementAcres" value={values.waterRequirementAcres} onChange={handleChange} />}
        </FormField>
        <FormField label={t('requests.message')} error={errors.message} hint={t('common.optional')} className="field--full">
          {(p) => <textarea {...p} className="input" name="message" value={values.message} onChange={handleChange} placeholder={t('requests.messagePlaceholder')} />}
        </FormField>

        <div className="request-summary field--full">
          <span>
            <MapPin size={14} aria-hidden="true" /> {user?.farmLocation ? t('requests.fromFarm', { farm: user.farmLocation.label, distance: formatDistance(distance) }) : t('requests.noFarmLocation')}
          </span>
          {estimate !== null && (
            <span>
              {t('requests.estimate')}: <strong>{formatPKR(estimate)}</strong>
            </span>
          )}
        </div>
        <p className="text-xs muted field--full">{t('requests.pendingNote')}</p>
      </form>
    </Modal>
  );
}
