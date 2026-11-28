import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { Button, Card, DataState, FormField, PageHeader, SelectInput, Toggle, errorMessage } from '../../components/ui';
import { LocationPicker } from '../../components/map/LocationPicker';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { tubewellService } from '../../services/tubewellService';
import { POWER_SOURCES, TUBEWELL_STATUSES, WATER_LEVELS } from '../../utils/constants';
import { maxLength, maxNumber, minLength, minNumber, required } from '../../utils/validators';

const EMPTY = {
  name: '',
  address: '',
  location: null,
  status: 'Available',
  waterLevel: 'Moderate',
  pricePerHour: '',
  flowRateCusec: '',
  powerSource: 'Electric',
  depthFt: '',
  open: '06:00',
  close: '18:00',
  notes: '',
  isListed: true,
};

const RULES = {
  name: [required(), minLength(3), maxLength(60)],
  address: [required(), maxLength(120)],
  location: [required('Select the tubewell location on the map')],
  pricePerHour: [required(), minNumber(100), maxNumber(10000)],
  flowRateCusec: [required(), minNumber(0.1), maxNumber(10)],
  depthFt: [minNumber(10), maxNumber(2000)],
  open: [required()],
  close: [required(), (value, all) => (value && all.open && value <= all.open ? 'Closing time must be after opening time' : undefined)],
  notes: [maxLength(300)],
};

const toForm = (t) => ({
  ...EMPTY,
  ...t,
  location: t.lat != null ? { lat: t.lat, lng: t.lng } : null,
  pricePerHour: t.pricePerHour ?? '',
  flowRateCusec: t.flowRateCusec ?? '',
  depthFt: t.depthFt ?? '',
  open: t.operatingHours?.open ?? '06:00',
  close: t.operatingHours?.close ?? '18:00',
});

const toPayload = ({ location, open, close, ...v }) => ({
  name: v.name.trim(),
  address: v.address.trim(),
  lat: location.lat,
  lng: location.lng,
  status: v.status,
  waterLevel: v.waterLevel,
  pricePerHour: v.pricePerHour,
  flowRateCusec: v.flowRateCusec,
  powerSource: v.powerSource,
  depthFt: v.depthFt,
  operatingHours: { open, close },
  notes: v.notes.trim(),
  isListed: v.isListed,
});

/** Register a new tubewell or edit an existing one (with GPS / map location). */
export default function TubewellFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { data, loading, error, reload } = useAsync(() => (isEdit ? tubewellService.getTubewell(id) : Promise.resolve(null)), [id]);

  return (
    <div className="page">
      <Link to="/owner/tubewells" className="see-all">
        <ArrowLeft size={14} aria-hidden="true" /> Back to My Tubewells
      </Link>
      <PageHeader title={isEdit ? 'Edit tubewell' : 'Register a tubewell'} description="Farmers see this information on the map and the tubewell page." />
      <DataState loading={isEdit && loading} error={error} onRetry={reload}>
        {() => <TubewellForm key={data?.id ?? 'new'} initial={data ? toForm(data) : EMPTY} id={id} />}
      </DataState>
    </div>
  );
}

function TubewellForm({ initial, id }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [formError, setFormError] = useState('');
  const rules = useMemo(() => RULES, []);
  const { values, errors, submitting, handleChange, setFieldValue, handleSubmit } = useForm(initial, rules);

  const submit = handleSubmit(async (formValues) => {
    setFormError('');
    try {
      const payload = toPayload(formValues);
      const saved = id ? await tubewellService.updateTubewell(id, payload) : await tubewellService.createTubewell(payload);
      toast.success(id ? `${saved.name} updated.` : `${saved.name} registered. Now publish some free slots.`);
      navigate(id ? '/owner/tubewells' : `/owner/availability?tubewell=${saved.id}`);
    } catch (err) {
      setFormError(errorMessage(err));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="stack">
      <Card title="Basic information">
        <div className="form-grid">
          <FormField label="Tubewell name" required error={errors.name}>
            {(p) => <input {...p} className="input" name="name" value={values.name} onChange={handleChange} placeholder="e.g. Ali Tubewell – Chak 207" />}
          </FormField>
          <FormField label="Address / landmark" required error={errors.address}>
            {(p) => <input {...p} className="input" name="address" value={values.address} onChange={handleChange} placeholder="e.g. Chak 207 RB, Jhang Road" />}
          </FormField>
          <FormField label="Location" required error={errors.location} hint="Click the map, drag the pin or use GPS." className="field--full">
            {() => <LocationPicker value={values.location} onChange={(point) => setFieldValue('location', point)} invalid={Boolean(errors.location)} height={300} />}
          </FormField>
        </div>
      </Card>

      <Card title="Water, price and hours">
        <div className="form-grid">
          <FormField label="Price per hour (Rs)" required error={errors.pricePerHour}>
            {(p) => <input {...p} className="input" type="number" min="0" step="50" name="pricePerHour" value={values.pricePerHour} onChange={handleChange} />}
          </FormField>
          <FormField label="Flow rate (cusec)" required error={errors.flowRateCusec} hint="1 cusec ≈ 101,940 litres per hour">
            {(p) => <input {...p} className="input" type="number" min="0" step="0.1" name="flowRateCusec" value={values.flowRateCusec} onChange={handleChange} />}
          </FormField>
          <FormField label="Status">
            {(p) => <SelectInput {...p} name="status" value={values.status} onChange={handleChange} options={TUBEWELL_STATUSES} />}
          </FormField>
          <FormField label="Water level">
            {(p) => <SelectInput {...p} name="waterLevel" value={values.waterLevel} onChange={handleChange} options={WATER_LEVELS} />}
          </FormField>
          <FormField label="Power source">
            {(p) => <SelectInput {...p} name="powerSource" value={values.powerSource} onChange={handleChange} options={POWER_SOURCES} />}
          </FormField>
          <FormField label="Bore depth (ft)" error={errors.depthFt} hint="Optional">
            {(p) => <input {...p} className="input" type="number" min="0" name="depthFt" value={values.depthFt} onChange={handleChange} />}
          </FormField>
          <FormField label="Opens at" required error={errors.open}>
            {(p) => <input {...p} className="input" type="time" step="1800" name="open" value={values.open} onChange={handleChange} />}
          </FormField>
          <FormField label="Closes at" required error={errors.close}>
            {(p) => <input {...p} className="input" type="time" step="1800" name="close" value={values.close} onChange={handleChange} />}
          </FormField>
          <FormField label="Notes for farmers" error={errors.notes} className="field--full">
            {(p) => <textarea {...p} className="input" rows={3} name="notes" value={values.notes} onChange={handleChange} placeholder="e.g. Watercourse reaches Chak 208 fields" />}
          </FormField>
          <div className="field--full">
            <Toggle label="Listed on the farmers' map" description="Turn off to hide this tubewell without deleting it." checked={values.isListed} onChange={(e) => setFieldValue('isListed', e.target.checked)} />
          </div>
        </div>
      </Card>

      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <div className="row">
        <Button type="submit" icon={Save} loading={submitting}>
          {id ? 'Save changes' : 'Register tubewell'}
        </Button>
        <Link to="/owner/tubewells" className="btn btn--ghost btn--md">
          Cancel
        </Link>
      </div>
    </form>
  );
}
