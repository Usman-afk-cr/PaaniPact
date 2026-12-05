import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Droplets, Layers, MapPin, Pencil, Plus, Ruler, Sprout, Trash } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, FormField, MockDataNotice, Modal, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { LocationPicker } from '../../components/map/LocationPicker';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { cropProfileService } from '../../services/cropProfileService';
import { SOIL_TYPES } from '../../utils/constants';
import { formatDate, todayIso } from '../../utils/format';
import { maxNumber, minNumber, required } from '../../utils/validators';

const AQUACROP_CROPS = ['Wheat', 'Rice', 'Cotton', 'Maize', 'Sugarcane', 'Potato'];

const EMPTY = {
  cropType: 'Wheat',
  fieldAreaAcres: '',
  soilType: 'Loam',
  sowingDate: '',
  simulationEndDate: '',
  locationLabel: 'Farm location',
  farmPoint: null,
};

const RULES = {
  cropType: [required()],
  fieldAreaAcres: [required(), minNumber(0.25), maxNumber(5000)],
  soilType: [required()],
  sowingDate: [
    required(),
    (value) => value && value > todayIso()
      ? 'Sowing date cannot be in the future'
      : undefined,
  ],
  simulationEndDate: [
    required(),
    (value, all) => {
      if (!value || !all.sowingDate) return undefined;
      const days = (Date.parse(value) - Date.parse(all.sowingDate)) / 86400000;
      if (days < 30) return 'Simulation must cover at least 30 days after sowing.';
      if (days > 730) return 'Simulation duration cannot exceed 730 days.';
      return undefined;
    },
  ],
  locationLabel: [
    required(),
    (value) => value && value.trim().length < 2
      ? 'Enter a location label with at least 2 characters.'
      : undefined,
  ],
};

function ProfileForm({ initial, onSubmit, onCancel }) {
  const {
    values,
    errors,
    submitting,
    handleChange,
    handleSubmit,
    setFieldValue,
  } = useForm(initial, RULES);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="form-grid">
        <FormField label="Crop" required error={errors.cropType}>
          {(props) => (
            <SelectInput
              {...props}
              name="cropType"
              value={values.cropType}
              onChange={handleChange}
              options={AQUACROP_CROPS}
            />
          )}
        </FormField>

        <FormField label="Soil type" required error={errors.soilType}>
          {(props) => (
            <SelectInput
              {...props}
              name="soilType"
              value={values.soilType}
              onChange={handleChange}
              options={SOIL_TYPES}
            />
          )}
        </FormField>

        <FormField label="Field area (acres)" required error={errors.fieldAreaAcres}>
          {(props) => (
            <input
              {...props}
              className="input"
              type="number"
              min="0.25"
              max="5000"
              step="0.25"
              name="fieldAreaAcres"
              value={values.fieldAreaAcres}
              onChange={handleChange}
              placeholder="e.g. 5"
            />
          )}
        </FormField>

        <FormField label="Sowing date" required error={errors.sowingDate}>
          {(props) => (
            <input
              {...props}
              className="input"
              type="date"
              max={todayIso()}
              name="sowingDate"
              value={values.sowingDate}
              onChange={handleChange}
            />
          )}
        </FormField>

        <FormField
          label="Simulation end date"
          required
          error={errors.simulationEndDate}
          hint="Choose a date 30 to 730 days after sowing."
        >
          {(props) => (
            <input
              {...props}
              className="input"
              type="date"
              min={values.sowingDate || undefined}
              name="simulationEndDate"
              value={values.simulationEndDate}
              onChange={handleChange}
            />
          )}
        </FormField>

        <FormField
          label="Field location name"
          required
          error={errors.locationLabel}
          hint="For example, Village Chak 45 or North Field."
        >
          {(props) => (
            <input
              {...props}
              className="input"
              name="locationLabel"
              value={values.locationLabel}
              onChange={handleChange}
              maxLength={80}
            />
          )}
        </FormField>

        <FormField
          label="Select exact field location on map"
          required
          className="field--full"
          hint="Click the map to place the pin. This location is used for AquaCrop weather data."
        >
          {() => (
            <LocationPicker
              value={values.farmPoint}
              onChange={(point) => setFieldValue('farmPoint', point)}
              height={280}
            />
          )}
        </FormField>

        {values.farmPoint && (
          <p className="field--full text-xs muted">
            Selected coordinates: {Number(values.farmPoint.lat).toFixed(5)}, {Number(values.farmPoint.lng).toFixed(5)}
          </p>
        )}
      </div>

      <div className="settings-actions">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Save crop profile
        </Button>
      </div>
    </form>
  );
}

export default function CropProfilesPage() {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const {
    data: profiles,
    loading,
    error,
    reload,
  } = useAsync(
    () => cropProfileService.getMyCropProfiles(),
    [],
    { refreshOn: ['cropProfiles'] }
  );

  const save = async (values) => {
    try {
      if (!values.farmPoint || !Number.isFinite(Number(values.farmPoint.lat)) || !Number.isFinite(Number(values.farmPoint.lng))) {
        toast.error('Please select your field location on the map.');
        return;
      }

      if (editing === 'new') {
        await cropProfileService.createCropProfile(values);
        toast.success(`${values.cropType} crop profile added.`);
      } else {
        await cropProfileService.updateCropProfile(editing.id, values);
        toast.success('Crop profile updated.');
      }

      setEditing(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await cropProfileService.deleteCropProfile(toDelete.id);
      toast.success(`${toDelete.name} deleted.`);
      setToDelete(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Crop Profiles"
        description="Save your crop, soil, field size, sowing period and exact field location for AquaCrop insights."
        actions={
          <>
            <MockDataNotice />
            <Button icon={Plus} onClick={() => setEditing('new')}>
              Add crop profile
            </Button>
          </>
        }
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={profiles?.length === 0}
        empty={
          <Card>
            <EmptyState
              icon={Sprout}
              title="No crop profiles yet"
              message="Add a supported crop and select its field location to get started."
              action={
                <Button icon={Plus} onClick={() => setEditing('new')}>
                  Add crop profile
                </Button>
              }
            />
          </Card>
        }
      >
        {() => (
          <div className="crop-grid">
            {profiles.map((profile) => (
              <article key={profile.id} className="crop-card">
                <div className="crop-card__header">
                  <div className="crop-card__title-wrap">
                    <span className="crop-card__avatar" aria-hidden="true">
                      <Sprout size={18} />
                    </span>
                    <div>
                      <h3 className="crop-card__title">{profile.name}</h3>
                      <p className="crop-card__variety">{profile.cropType}</p>
                    </div>
                  </div>
                  <Badge variant="green">{profile.soilType}</Badge>
                </div>

                <ul className="crop-card__meta">
                  <li>
                    <Ruler size={14} aria-hidden="true" /> {profile.fieldAreaAcres} acres
                  </li>
                  <li>
                    <CalendarDays size={14} aria-hidden="true" /> Sown {formatDate(profile.sowingDate)}
                  </li>
                  <li>
                    <CalendarDays size={14} aria-hidden="true" /> Simulation ends {formatDate(profile.simulationEndDate)}
                  </li>
                  <li>
                    <MapPin size={14} aria-hidden="true" /> {profile.locationLabel}
                  </li>
                  <li>
                    <Droplets size={14} aria-hidden="true" /> {profile.latitude.toFixed(4)}, {profile.longitude.toFixed(4)}
                  </li>
                  <li>
                    <Layers size={14} aria-hidden="true" /> AquaCrop-ready field profile
                  </li>
                </ul>

                <div className="crop-card__actions">
                  <Link to={`/farmer/aquacrop?profile=${profile.id}`} className="btn btn--secondary btn--sm">
                    <Droplets size={14} aria-hidden="true" /> Check water need
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Pencil}
                    onClick={() => setEditing(profile)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash}
                    onClick={() => setToDelete(profile)}
                  >
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </DataState>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add crop profile' : 'Edit crop profile'}
        size="lg"
      >
        {editing && (
          <ProfileForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? EMPTY : { ...EMPTY, ...editing }}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete crop profile?"
        message={toDelete ? `${toDelete.name} will be removed. Past simulation records remain unchanged.` : ''}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
        loading={busy}
      />
    </div>
  );
}
