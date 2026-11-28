import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormField, Modal, SelectInput } from '../ui';
import { useForm } from '../../hooks/useForm';
import { IRRIGATION_METHODS, SCHEDULE_STATUSES, WATER_SOURCES } from '../../utils/constants';
import { dateNotBefore, maxLength, maxNumber, minNumber, required } from '../../utils/validators';
import { todayIso, tv } from '../../utils/format';

const EMPTY = {
  field: '',
  crop: '',
  date: todayIso(),
  startTime: '06:00',
  durationMinutes: 60,
  method: 'Flood',
  waterSource: 'Own tube well',
  status: 'Scheduled',
  notes: '',
};

/**
 * Add / edit irrigation schedule.
 * @param zones     irrigation zones – used to offer field choices and auto-fill the crop
 * @param schedule  schedule to edit, or a partial object to pre-fill a new one
 */
export function ScheduleFormModal({ open, schedule, zones, onClose, onSubmit }) {
  const { t } = useTranslation();
  const isEdit = Boolean(schedule?.id);
  const initialValues = useMemo(() => ({ ...EMPTY, ...schedule }), [schedule]);

  const rules = useMemo(
    () => ({
      field: [required()],
      date: isEdit ? [required()] : [required(), dateNotBefore(todayIso())],
      startTime: [required()],
      durationMinutes: [required(), minNumber(15), maxNumber(720)],
      notes: [maxLength(200)],
    }),
    [isEdit],
  );

  const { values, errors, submitting, handleChange, setFieldValue, handleSubmit, reset } = useForm(initialValues, rules);

  useEffect(() => {
    if (open) reset(initialValues);
  }, [open, initialValues, reset]);

  const onFieldChange = (event) => {
    handleChange(event);
    const zone = zones.find((z) => z.field === event.target.value);
    if (zone) {
      setFieldValue('crop', zone.crop);
      setFieldValue('method', zone.method);
    }
  };

  const submit = handleSubmit((formValues) => onSubmit({ ...formValues, durationMinutes: Number(formValues.durationMinutes) }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? t('irrigation.editSchedule') : t('irrigation.newSchedule')}
      description={t('irrigation.scheduleDescription')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="schedule-form" loading={submitting}>
            {isEdit ? t('common.saveChanges') : t('irrigation.addSchedule')}
          </Button>
        </>
      }
    >
      <form id="schedule-form" className="form-grid" onSubmit={submit} noValidate>
        <FormField label={t('irrigation.field')} required error={errors.field} className="field--full">
          {(p) => (
            <SelectInput
              {...p}
              name="field"
              value={values.field}
              onChange={onFieldChange}
              placeholder={t('irrigation.selectField')}
              options={zones.map((z) => ({ value: z.field, label: `${z.field} (${tv(z.crop)})` }))}
            />
          )}
        </FormField>
        <FormField label={t('common.date')} required error={errors.date}>
          {(p) => <input {...p} className="input" type="date" name="date" value={values.date} onChange={handleChange} />}
        </FormField>
        <FormField label={t('irrigation.startTime')} required error={errors.startTime}>
          {(p) => <input {...p} className="input" type="time" name="startTime" value={values.startTime} onChange={handleChange} />}
        </FormField>
        <FormField label={t('irrigation.durationMinutes')} required error={errors.durationMinutes}>
          {(p) => <input {...p} className="input" type="number" min="15" step="15" name="durationMinutes" value={values.durationMinutes} onChange={handleChange} />}
        </FormField>
        <FormField label={t('irrigation.method')}>
          {(p) => <SelectInput {...p} name="method" value={values.method} onChange={handleChange} options={IRRIGATION_METHODS} translate={tv} />}
        </FormField>
        <FormField label={t('irrigation.source')}>
          {(p) => <SelectInput {...p} name="waterSource" value={values.waterSource} onChange={handleChange} options={WATER_SOURCES} translate={tv} />}
        </FormField>
        {isEdit && (
          <FormField label={t('common.status')}>
            {(p) => <SelectInput {...p} name="status" value={values.status} onChange={handleChange} options={SCHEDULE_STATUSES} translate={tv} />}
          </FormField>
        )}
        <FormField label={t('crops.form.notes')} error={errors.notes} className="field--full">
          {(p) => <textarea {...p} className="input" name="notes" value={values.notes} onChange={handleChange} placeholder={t('common.optional')} />}
        </FormField>
      </form>
    </Modal>
  );
}
