import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormField, Modal, SegmentedControl, SelectInput, errorMessage } from '../ui';
import { LocationPicker } from '../map/LocationPicker';
import { useForm } from '../../hooks/useForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tubeWellService } from '../../api/tubeWellService';
import { OPERATIONAL_STATUSES, POWER_SOURCES, PRESET_LOCATIONS, TUBEWELL_AVAILABILITY, WATER_LEVELS } from '../../utils/constants';
import { PHONE_PATTERN, maxLength, maxNumber, minLength, minNumber, pattern, required } from '../../utils/validators';
import { isolate, tv } from '../../utils/format';

const EMPTY = {
  name: '',
  ownerName: '',
  ownerPhone: '',
  district: 'Faisalabad',
  address: '',
  lat: '',
  lng: '',
  waterAvailability: 'High',
  operationalStatus: 'Operational',
  availability: 'Available',
  open: '06:00',
  close: '20:00',
  flowRateCusec: '',
  pricePerHour: '',
  powerSource: 'Electric',
  depthFt: '',
  notes: '',
  ownerMode: 'existing',
  ownerId: '',
};

const closeAfterOpen = (value, values) => (value && values.open && value <= values.open ? 'validation.closeAfterOpen' : undefined);

/**
 * Register or edit a tube well.
 * - Owner: owner name/phone default to their profile.
 * - Admin: additionally chooses the owner – an existing owner account, or an owner who isn't
 *   registered yet (ownership is then "pending verification").
 */
export function TubeWellFormModal({ open, tubeWell, owners = [], onClose, onSaved }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const isEdit = Boolean(tubeWell);

  const initialValues = useMemo(() => {
    if (tubeWell) {
      return {
        ...EMPTY,
        ...tubeWell,
        lat: tubeWell.lat,
        lng: tubeWell.lng,
        open: tubeWell.operatingHours?.open ?? '06:00',
        close: tubeWell.operatingHours?.close ?? '20:00',
        flowRateCusec: tubeWell.flowRateCusec ?? '',
        pricePerHour: tubeWell.pricePerHour ?? '',
        depthFt: tubeWell.depthFt ?? '',
      };
    }
    return isAdmin ? EMPTY : { ...EMPTY, ownerName: user.name, ownerPhone: user.phone, district: user.district ?? 'Faisalabad' };
  }, [tubeWell, isAdmin, user]);

  const rules = useMemo(
    () => ({
      name: [required(), minLength(3), maxLength(60)],
      ownerPhone: [pattern(PHONE_PATTERN, 'validation.phone')],
      address: [required(), maxLength(100)],
      lat: [required('validation.locationRequired'), minNumber(-90), maxNumber(90)],
      lng: [required('validation.locationRequired'), minNumber(-180), maxNumber(180)],
      open: [required()],
      close: [required(), closeAfterOpen],
      flowRateCusec: [minNumber(0), maxNumber(20)],
      pricePerHour: [minNumber(0), maxNumber(100000)],
      depthFt: [minNumber(0), maxNumber(2000)],
      notes: [maxLength(300)],
    }),
    [],
  );

  const { values, errors, submitting, handleChange, setValues, handleSubmit, reset } = useForm(initialValues, rules);

  // Owner fields are only checked after the first submit attempt (like the other fields).
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    if (open) {
      reset(initialValues);
      setAttempted(false);
    }
  }, [open, initialValues, reset]);

  // Admin-only owner checks depend on the chosen mode, so they run here.
  const ownerErrors = {};
  if (isAdmin && !isEdit) {
    if (values.ownerMode === 'existing' && !values.ownerId) ownerErrors.ownerId = 'validation.ownerRequired';
    if (values.ownerMode === 'unregistered') {
      if (!values.ownerName?.trim()) ownerErrors.ownerName = 'validation.required';
      if (!values.ownerPhone?.trim()) ownerErrors.ownerPhone = 'validation.required';
    }
  }

  const submit = handleSubmit(async (formValues) => {
    if (Object.keys(ownerErrors).length) {
      setAttempted(true);
      return;
    }
    // eslint-disable-next-line no-unused-vars
    const { open: opens, close: closes, ...rest } = formValues;
    const payload = {
      ...rest,
      lat: Number(formValues.lat),
      lng: Number(formValues.lng),
      operatingHours: { open: opens, close: closes },
    };
    try {
      const saved = isEdit ? await tubeWellService.update(tubeWell.id, payload) : await tubeWellService.create(payload);
      toast.success(t(isEdit ? 'tubeWell.updated' : 'tubeWell.registered', { id: saved.id }));
      onSaved?.(saved);
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  });

  const showOwnerError = (field) => (attempted ? ownerErrors[field] : undefined);
  const point = values.lat !== '' && values.lng !== '' ? { lat: Number(values.lat), lng: Number(values.lng) } : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? t('tubeWell.editTitle', { id: tubeWell.id }) : isAdmin ? t('tubeWell.registerForOwner') : t('tubeWell.registerTitle')}
      description={t('common.requiredNote')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="tubewell-form" loading={submitting} onClick={() => setAttempted(true)}>
            {isEdit ? t('common.saveChanges') : t('tubeWell.register')}
          </Button>
        </>
      }
    >
      <form id="tubewell-form" className="form-grid" onSubmit={submit} noValidate>
        {isAdmin && !isEdit && (
          <>
            <p className="form-section field--full">{t('tubeWell.sectionOwner')}</p>
            <div className="field--full">
              <SegmentedControl
                label={t('tubeWell.ownerMode')}
                value={values.ownerMode}
                onChange={(mode) => setValues((v) => ({ ...v, ownerMode: mode }))}
                options={[
                  { value: 'existing', label: t('tubeWell.existingOwner') },
                  { value: 'unregistered', label: t('tubeWell.unregisteredOwner') },
                ]}
              />
              <p className="field__hint" style={{ marginTop: 6 }}>
                {t(values.ownerMode === 'existing' ? 'tubeWell.existingOwnerHint' : 'tubeWell.unregisteredOwnerHint')}
              </p>
            </div>
            {values.ownerMode === 'existing' ? (
              <FormField label={t('tubeWell.owner')} required error={showOwnerError('ownerId')} className="field--full">
                {(p) => (
                  <SelectInput
                    {...p}
                    name="ownerId"
                    value={values.ownerId}
                    onChange={handleChange}
                    placeholder={t('tubeWell.selectOwner')}
                    options={owners.map((o) => ({ value: o.id, label: `${o.name} (${isolate(o.phone)})${o.status !== 'active' ? ` – ${tv(o.status)}` : ''}` }))}
                  />
                )}
              </FormField>
            ) : (
              <>
                <FormField label={t('tubeWell.ownerName')} required error={showOwnerError('ownerName')}>
                  {(p) => <input {...p} className="input" name="ownerName" value={values.ownerName} onChange={handleChange} />}
                </FormField>
                <FormField label={t('tubeWell.ownerPhone')} required error={showOwnerError('ownerPhone') || errors.ownerPhone}>
                  {(p) => <input {...p} className="input" type="tel" name="ownerPhone" value={values.ownerPhone} onChange={handleChange} placeholder="03XX-XXXXXXX" />}
                </FormField>
              </>
            )}
          </>
        )}

        <p className="form-section field--full">{t('tubeWell.sectionDetails')}</p>
        <FormField label={t('tubeWell.name')} required error={errors.name} className="field--full">
          {(p) => <input {...p} className="input" name="name" value={values.name} onChange={handleChange} placeholder={t('tubeWell.namePlaceholder')} />}
        </FormField>
        {!isAdmin && (
          <>
            <FormField label={t('tubeWell.ownerName')}>
              {(p) => <input {...p} className="input" name="ownerName" value={values.ownerName} onChange={handleChange} />}
            </FormField>
            <FormField label={t('tubeWell.contactNumber')} error={errors.ownerPhone}>
              {(p) => <input {...p} className="input" type="tel" name="ownerPhone" value={values.ownerPhone} onChange={handleChange} />}
            </FormField>
          </>
        )}
        {isAdmin && isEdit && (
          <FormField label={t('tubeWell.contactNumber')} error={errors.ownerPhone}>
            {(p) => <input {...p} className="input" type="tel" name="ownerPhone" value={values.ownerPhone} onChange={handleChange} />}
          </FormField>
        )}

        <p className="form-section field--full">{t('tubeWell.sectionLocation')}</p>
        <FormField label={t('fields.district')}>
          {(p) => <SelectInput {...p} name="district" value={values.district} onChange={handleChange} options={PRESET_LOCATIONS.map((l) => l.name)} translate={tv} />}
        </FormField>
        <FormField label={t('tubeWell.address')} required error={errors.address}>
          {(p) => <input {...p} className="input" name="address" value={values.address} onChange={handleChange} placeholder={t('tubeWell.addressPlaceholder')} />}
        </FormField>
        <FormField label={t('tubeWell.mapLocation')} error={errors.lat || errors.lng} hint={t('tubeWell.mapLocationHint')} className="field--full">
          {() => (
            <LocationPicker
              value={point}
              onChange={(p) => setValues((v) => ({ ...v, lat: p.lat, lng: p.lng }))}
              center={PRESET_LOCATIONS.find((l) => l.name === values.district)}
              height={230}
              invalid={Boolean(errors.lat || errors.lng)}
            />
          )}
        </FormField>
        <FormField label={t('tubeWell.latitude')} required error={errors.lat}>
          {(p) => <input {...p} className="input" type="number" step="0.00001" name="lat" value={values.lat} onChange={handleChange} />}
        </FormField>
        <FormField label={t('tubeWell.longitude')} required error={errors.lng}>
          {(p) => <input {...p} className="input" type="number" step="0.00001" name="lng" value={values.lng} onChange={handleChange} />}
        </FormField>

        <p className="form-section field--full">{t('tubeWell.sectionOperation')}</p>
        <FormField label={t('tubeWell.waterAvailability')}>
          {(p) => <SelectInput {...p} name="waterAvailability" value={values.waterAvailability} onChange={handleChange} options={WATER_LEVELS} translate={tv} />}
        </FormField>
        <FormField label={t('tubeWell.operationalStatus')}>
          {(p) => <SelectInput {...p} name="operationalStatus" value={values.operationalStatus} onChange={handleChange} options={OPERATIONAL_STATUSES} translate={tv} />}
        </FormField>
        <FormField label={t('tubeWell.availability')}>
          {(p) => <SelectInput {...p} name="availability" value={values.availability} onChange={handleChange} options={TUBEWELL_AVAILABILITY} translate={tv} />}
        </FormField>
        <FormField label={t('tubeWell.powerSource')}>
          {(p) => <SelectInput {...p} name="powerSource" value={values.powerSource} onChange={handleChange} options={POWER_SOURCES} translate={tv} />}
        </FormField>
        <FormField label={t('tubeWell.opens')} required error={errors.open}>
          {(p) => <input {...p} className="input" type="time" name="open" value={values.open} onChange={handleChange} />}
        </FormField>
        <FormField label={t('tubeWell.closes')} required error={errors.close}>
          {(p) => <input {...p} className="input" type="time" name="close" value={values.close} onChange={handleChange} />}
        </FormField>
        <FormField label={t('tubeWell.capacityCusec')} error={errors.flowRateCusec} hint={t('common.optional')}>
          {(p) => <input {...p} className="input" type="number" step="0.1" min="0" name="flowRateCusec" value={values.flowRateCusec} onChange={handleChange} />}
        </FormField>
        <FormField label={t('tubeWell.pricePerHour')} error={errors.pricePerHour} hint={t('common.optional')}>
          {(p) => <input {...p} className="input" type="number" step="50" min="0" name="pricePerHour" value={values.pricePerHour} onChange={handleChange} />}
        </FormField>
        <FormField label={t('tubeWell.depthFt')} error={errors.depthFt} hint={t('common.optional')}>
          {(p) => <input {...p} className="input" type="number" min="0" name="depthFt" value={values.depthFt} onChange={handleChange} />}
        </FormField>
        <FormField label={t('tubeWell.additionalInfo')} error={errors.notes} className="field--full">
          {(p) => <textarea {...p} className="input" name="notes" value={values.notes} onChange={handleChange} placeholder={t('tubeWell.notesPlaceholder')} />}
        </FormField>
      </form>
    </Modal>
  );
}
