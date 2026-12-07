import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Droplets, Layers, Pencil, Plus, Ruler, Sprout, Trash } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, FormField, MockDataNotice, Modal, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { cropProfileService } from '../../services/cropProfileService';
import { CROP_TYPES, GROWTH_STAGES, IRRIGATION_METHODS, SOIL_TYPES } from '../../utils/constants';
import { formatDate, todayIso } from '../../utils/format';
import { maxLength, maxNumber, minNumber, required } from '../../utils/validators';

const EMPTY = { name: '', cropType: 'Wheat', variety: '', fieldAreaAcres: '', sowingDate: '', growthStage: 'Initial', soilType: 'Loam', irrigationMethod: 'Flood', lastIrrigationDate: '', notes: '' };
const RULES = {
  name: [required(), maxLength(50)],
  cropType: [required()],
  fieldAreaAcres: [required(), minNumber(0.25), maxNumber(5000)],
  sowingDate: [required(), (v) => (v && v > todayIso() ? 'Sowing date cannot be in the future' : undefined)],
  growthStage: [required()],
  lastIrrigationDate: [(v, all) => (v && all.sowingDate && v < all.sowingDate ? 'Must be on or after the sowing date' : v && v > todayIso() ? 'Cannot be in the future' : undefined)],
  notes: [maxLength(300)],
};

function ProfileForm({ initial, onSubmit, onCancel }) {
  const { values, errors, submitting, handleChange, handleSubmit } = useForm(initial, RULES);
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="form-grid">
        <FormField label="Field / profile name" required error={errors.name}>
          {(p) => <input {...p} className="input" name="name" value={values.name} onChange={handleChange} placeholder="e.g. Wheat – Field A" />}
        </FormField>
        <FormField label="Crop" required error={errors.cropType}>
          {(p) => <SelectInput {...p} name="cropType" value={values.cropType} onChange={handleChange} options={CROP_TYPES} />}
        </FormField>
        <FormField label="Variety" hint="Optional">
          {(p) => <input {...p} className="input" name="variety" value={values.variety} onChange={handleChange} />}
        </FormField>
        <FormField label="Field area (acres)" required error={errors.fieldAreaAcres}>
          {(p) => <input {...p} className="input" type="number" min="0" step="0.25" name="fieldAreaAcres" value={values.fieldAreaAcres} onChange={handleChange} />}
        </FormField>
        <FormField label="Sowing date" required error={errors.sowingDate}>
          {(p) => <input {...p} className="input" type="date" max={todayIso()} name="sowingDate" value={values.sowingDate} onChange={handleChange} />}
        </FormField>
        <FormField label="Growth stage" required error={errors.growthStage}>
          {(p) => <SelectInput {...p} name="growthStage" value={values.growthStage} onChange={handleChange} options={GROWTH_STAGES} />}
        </FormField>
        <FormField label="Soil type">
          {(p) => <SelectInput {...p} name="soilType" value={values.soilType} onChange={handleChange} options={SOIL_TYPES} />}
        </FormField>
        <FormField label="Irrigation method">
          {(p) => <SelectInput {...p} name="irrigationMethod" value={values.irrigationMethod} onChange={handleChange} options={IRRIGATION_METHODS} />}
        </FormField>
        <FormField label="Last irrigation date" error={errors.lastIrrigationDate} hint="Used by FairTurn (water stress)">
          {(p) => <input {...p} className="input" type="date" max={todayIso()} name="lastIrrigationDate" value={values.lastIrrigationDate} onChange={handleChange} />}
        </FormField>
        <FormField label="Notes" error={errors.notes} className="field--full">
          {(p) => <textarea {...p} className="input" rows={2} name="notes" value={values.notes} onChange={handleChange} />}
        </FormField>
      </div>
      <div className="settings-actions">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Save profile
        </Button>
      </div>
    </form>
  );
}

/** Farmer's crop profiles – used for bookings, AquaCrop and FairTurn priority. */
export default function CropProfilesPage() {
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | profile
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data: profiles, loading, error, reload } = useAsync(() => cropProfileService.getMyCropProfiles(), [], { refreshOn: ['cropProfiles'] });

  const save = async (values) => {
    try {
      if (editing === 'new') {
        const created = await cropProfileService.createCropProfile(values);
        toast.success(`${created.name} added.`);
      } else {
        await cropProfileService.updateCropProfile(editing.id, values);
        toast.success('Crop profile updated.');
      }
      setEditing(null);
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
        description="Describe each field once – AquaCrop, bookings and FairTurn use these details."
        actions={
          <>
            <MockDataNotice />
            <Button icon={Plus} onClick={() => setEditing('new')}>
              Add crop profile
            </Button>
          </>
        }
      />
      <DataState loading={loading} error={error} onRetry={reload} isEmpty={profiles?.length === 0} empty={<Card><EmptyState icon={Sprout} title="No crop profiles yet" message="Add your first field to get irrigation insights." action={<Button icon={Plus} onClick={() => setEditing('new')}>Add crop profile</Button>} /></Card>}>
        {() => (
          <div className="crop-grid">
            {profiles.map((p) => (
              <article key={p.id} className="crop-card">
                <div className="crop-card__header">
                  <div className="crop-card__title-wrap">
                    <span className="crop-card__avatar" aria-hidden="true">
                      <Sprout size={18} />
                    </span>
                    <div>
                      <h3 className="crop-card__title">{p.name}</h3>
                      <p className="crop-card__variety">
                        {p.cropType}
                        {p.variety ? ` · ${p.variety}` : ''}
                      </p>
                    </div>
                  </div>
                  <Badge variant="green">{p.growthStage}</Badge>
                </div>
                <ul className="crop-card__meta">
                  <li>
                    <Ruler size={14} aria-hidden="true" /> {p.fieldAreaAcres} acres
                  </li>
                  <li>
                    <CalendarDays size={14} aria-hidden="true" /> Sown {formatDate(p.sowingDate)}
                  </li>
                  <li>
                    <Layers size={14} aria-hidden="true" /> {p.soilType}
                  </li>
                  <li>
                    <Droplets size={14} aria-hidden="true" /> {p.irrigationMethod}
                    {p.lastIrrigationDate ? ` · last ${formatDate(p.lastIrrigationDate)}` : ''}
                  </li>
                </ul>
                {p.notes && <p className="text-sm muted">{p.notes}</p>}
                <div className="crop-card__actions">
                  <Link to={`/farmer/aquacrop?profile=${p.id}`} className="btn btn--secondary btn--sm">
                    <Droplets size={14} aria-hidden="true" /> Check water need
                  </Link>
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(p)}>
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" icon={Trash} onClick={() => setToDelete(p)}>
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </DataState>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add crop profile' : 'Edit crop profile'} size="lg">
        {editing && <ProfileForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? EMPTY : { ...EMPTY, ...editing, lastIrrigationDate: editing.lastIrrigationDate ?? '' }} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog open={Boolean(toDelete)} title="Delete crop profile?" message={toDelete ? `${toDelete.name} will be removed. Past bookings keep their crop label.` : ''} onConfirm={remove} onCancel={() => setToDelete(null)} loading={busy} />
    </div>
  );
}
