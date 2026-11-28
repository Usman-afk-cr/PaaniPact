import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormField, Modal, SelectInput } from '../ui';
import { useForm } from '../../hooks/useForm';
import { CROP_HEALTH, CROP_OPTIONS, CROP_STAGES } from '../../utils/constants';
import { dateOnOrAfter, maxLength, maxNumber, minNumber, required } from '../../utils/validators';
import { todayIso, tv } from '../../utils/format';

const EMPTY_CROP = {
  name: '',
  variety: '',
  field: '',
  areaAcres: '',
  plantingDate: todayIso(),
  expectedHarvest: '',
  stage: 'Sowing',
  health: 'Healthy',
  progress: 0,
  notes: '',
};

const RULES = {
  name: [required(), maxLength(40)],
  variety: [maxLength(40)],
  field: [required(), maxLength(60)],
  areaAcres: [required(), minNumber(0.1), maxNumber(5000)],
  plantingDate: [required()],
  expectedHarvest: [required(), dateOnOrAfter('plantingDate', 'validation.harvestAfterPlanting')],
  progress: [required(), minNumber(0), maxNumber(100)],
  notes: [maxLength(300)],
};

/** Add / edit crop form. Pass `crop` to edit, or leave it empty to add a new one. */
export function CropFormModal({ open, crop, onClose, onSubmit }) {
  const { t } = useTranslation();
  const isEdit = Boolean(crop);
  const initialValues = useMemo(() => (crop ? { ...EMPTY_CROP, ...crop } : EMPTY_CROP), [crop]);
  const { values, errors, submitting, handleChange, handleSubmit, reset } = useForm(initialValues, RULES);

  useEffect(() => {
    if (open) reset(initialValues);
  }, [open, initialValues, reset]);

  const submit = handleSubmit(async (formValues) => {
    await onSubmit({ ...formValues, name: formValues.name.trim(), areaAcres: Number(formValues.areaAcres), progress: Number(formValues.progress) });
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? t('crops.editNamed', { name: tv(crop.name) }) : t('crops.addTitle')}
      description={t('common.requiredNote')}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="crop-form" loading={submitting}>
            {isEdit ? t('common.saveChanges') : t('crops.add')}
          </Button>
        </>
      }
    >
      <form id="crop-form" className="form-grid" onSubmit={submit} noValidate>
        <FormField label={t('crops.form.name')} required error={errors.name} hint={t('crops.form.nameHint')}>
          {(p) => <input {...p} className="input" name="name" value={values.name} onChange={handleChange} list="crop-suggestions" />}
        </FormField>
        <datalist id="crop-suggestions">
          {CROP_OPTIONS.map((c) => (
            <option key={c} value={c}>
              {tv(c)}
            </option>
          ))}
        </datalist>
        <FormField label={t('crops.form.variety')} error={errors.variety}>
          {(p) => <input {...p} className="input" name="variety" value={values.variety} onChange={handleChange} placeholder="Akbar-2019" />}
        </FormField>
        <FormField label={t('crops.form.field')} required error={errors.field}>
          {(p) => <input {...p} className="input" name="field" value={values.field} onChange={handleChange} placeholder={t('crops.form.fieldPlaceholder')} />}
        </FormField>
        <FormField label={t('crops.form.area')} required error={errors.areaAcres}>
          {(p) => <input {...p} className="input" type="number" step="0.1" min="0" name="areaAcres" value={values.areaAcres} onChange={handleChange} />}
        </FormField>
        <FormField label={t('crops.form.plantingDate')} required error={errors.plantingDate}>
          {(p) => <input {...p} className="input" type="date" name="plantingDate" value={values.plantingDate} onChange={handleChange} />}
        </FormField>
        <FormField label={t('crops.form.harvestDate')} required error={errors.expectedHarvest}>
          {(p) => <input {...p} className="input" type="date" name="expectedHarvest" value={values.expectedHarvest} onChange={handleChange} />}
        </FormField>
        <FormField label={t('crops.stage')} required>
          {(p) => <SelectInput {...p} name="stage" value={values.stage} onChange={handleChange} options={CROP_STAGES} translate={tv} />}
        </FormField>
        <FormField label={t('crops.health')} required>
          {(p) => <SelectInput {...p} name="health" value={values.health} onChange={handleChange} options={CROP_HEALTH} translate={tv} />}
        </FormField>
        <FormField label={t('crops.form.progress', { value: values.progress || 0 })} error={errors.progress} className="field--full">
          {(p) => <input {...p} className="range" type="range" min="0" max="100" step="1" name="progress" value={values.progress} onChange={handleChange} />}
        </FormField>
        <FormField label={t('crops.form.notes')} error={errors.notes} hint={`${values.notes?.length || 0}/300`} className="field--full">
          {(p) => <textarea {...p} className="input" name="notes" value={values.notes} onChange={handleChange} placeholder={t('crops.form.notesPlaceholder')} />}
        </FormField>
      </form>
    </Modal>
  );
}
