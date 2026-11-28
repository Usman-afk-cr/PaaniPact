import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Pencil, Power, PowerOff, Save } from 'lucide-react';
import { Badge, Button, ChipSelect, ConfirmDialog, FormField, Modal, SelectInput, errorMessage } from '../ui';
import { RequestsTable } from '../requests/RequestsTable';
import { TubeWellCard } from '../tubewells/TubeWellCard';
import { useForm } from '../../hooks/useForm';
import { useToast } from '../../context/ToastContext';
import { CROP_OPTIONS, PRESET_LOCATIONS } from '../../utils/constants';
import { EMAIL_PATTERN, PHONE_PATTERN, maxLength, minNumber, pattern, required } from '../../utils/validators';
import { formatDate, initials, tv } from '../../utils/format';
import 'leaflet/dist/leaflet.css';
import '../map/map.css';

const farmIcon = L.divIcon({
  className: 'map-pin-wrap',
  html: '<div class="map-pin" style="--pin-color: var(--cat-farmer)"><span class="map-pin__icon">●</span></div>',
  iconSize: [32, 40],
  iconAnchor: [16, 40],
});

function EditForm({ user, service, onSaved, onCancel }) {
  const { t } = useTranslation();
  const toast = useToast();
  const isFarmer = user.role === 'farmer';
  const initial = useMemo(
    () => ({
      name: user.name,
      phone: user.phone,
      email: user.email ?? '',
      district: user.district ?? '',
      tehsil: user.tehsil ?? '',
      village: user.village ?? '',
      ...(isFarmer ? { farmSizeAcres: user.farmSizeAcres ?? '', primaryCrops: user.primaryCrops ?? [] } : {}),
    }),
    [user, isFarmer],
  );
  const rules = {
    name: [required(), maxLength(60)],
    phone: [required(), pattern(PHONE_PATTERN, 'validation.phone')],
    email: [pattern(EMAIL_PATTERN, 'validation.email')],
    ...(isFarmer ? { farmSizeAcres: [required(), minNumber(0.5)] } : {}),
  };
  const { values, errors, submitting, handleChange, setFieldValue, handleSubmit } = useForm(initial, rules);

  const submit = handleSubmit(async (formValues) => {
    try {
      const updated = await service.update(user.id, formValues);
      toast.success(t('admin.userUpdated', { name: updated.name }));
      onSaved(updated);
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  });

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <FormField label={t('fields.fullName')} required error={errors.name}>
        {(p) => <input {...p} className="input" name="name" value={values.name} onChange={handleChange} />}
      </FormField>
      <FormField label={t('fields.mobile')} required error={errors.phone}>
        {(p) => <input {...p} className="input" type="tel" name="phone" value={values.phone} onChange={handleChange} />}
      </FormField>
      <FormField label={t('fields.email')} error={errors.email}>
        {(p) => <input {...p} className="input" type="email" name="email" value={values.email} onChange={handleChange} />}
      </FormField>
      <FormField label={t('fields.district')}>
        {(p) => <SelectInput {...p} name="district" value={values.district} onChange={handleChange} options={PRESET_LOCATIONS.map((l) => l.name)} translate={tv} />}
      </FormField>
      <FormField label={t('fields.tehsil')}>{(p) => <input {...p} className="input" name="tehsil" value={values.tehsil} onChange={handleChange} />}</FormField>
      <FormField label={t('fields.village')}>{(p) => <input {...p} className="input" name="village" value={values.village} onChange={handleChange} />}</FormField>
      {isFarmer && (
        <>
          <FormField label={t('fields.farmSize')} required error={errors.farmSizeAcres}>
            {(p) => <input {...p} className="input" type="number" step="0.5" name="farmSizeAcres" value={values.farmSizeAcres} onChange={handleChange} />}
          </FormField>
          <FormField label={t('fields.primaryCrops')} className="field--full">
            {(p) => <ChipSelect id={p.id} options={CROP_OPTIONS} value={values.primaryCrops} onChange={(list) => setFieldValue('primaryCrops', list)} translate={tv} />}
          </FormField>
        </>
      )}
      <div className="field--full row" style={{ justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" icon={Save} loading={submitting}>
          {t('common.saveChanges')}
        </Button>
      </div>
    </form>
  );
}

/**
 * Admin view of one farmer or owner: details, edit, (de)activate, farm/tube wells and requests.
 * @param service  farmerService or ownerService
 */
export function UserProfileModal({ user, service, requests = [], tubeWells = [], onClose, onChanged }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [tab, setTab] = useState('details');
  const [editing, setEditing] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTab('details');
    setEditing(false);
  }, [user?.id]);

  if (!user) return null;
  const isFarmer = user.role === 'farmer';
  const active = user.status === 'active';
  const userRequests = requests.filter((r) => r.farmerId === user.id || r.ownerId === user.id);
  const userWells = tubeWells.filter((w) => w.ownerId === user.id);

  const toggleStatus = async () => {
    setBusy(true);
    try {
      await service.setStatus(user.id, active ? 'inactive' : 'active');
      toast.success(t(active ? 'admin.userDeactivated' : 'admin.userActivated', { name: user.name }));
      setConfirmStatus(false);
      onChanged?.();
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const tabs = ['details', isFarmer ? 'farm' : 'wells', 'requests'];

  return (
    <Modal open onClose={onClose} size="lg" title={user.name} description={t(isFarmer ? 'admin.farmerProfile' : 'admin.ownerProfile')}>
      <div className="stack">
        <div className="profile-summary">
          <span className={`avatar avatar--lg avatar--${user.role}`} aria-hidden="true">
            {initials(user.name)}
          </span>
          <div style={{ flex: 1 }}>
            <p className="fw-600">{user.name}</p>
            <p className="text-sm muted ltr">{user.phone}</p>
          </div>
          <Badge value={user.status} dot>
            {tv(user.status)}
          </Badge>
        </div>

        <div className="tabs-bar" role="tablist">
          {tabs.map((key) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
              {t(`admin.tabs.${key}`)}
            </button>
          ))}
        </div>

        {tab === 'details' &&
          (editing ? (
            <EditForm
              user={user}
              service={service}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setEditing(false);
                onChanged?.();
              }}
            />
          ) : (
            <>
              <dl className="kv">
                <div className="kv__item">
                  <dt>{t('fields.email')}</dt>
                  <dd>{user.email || '—'}</dd>
                </div>
                <div className="kv__item">
                  <dt>{t('fields.district')}</dt>
                  <dd>{tv(user.district)}</dd>
                </div>
                <div className="kv__item">
                  <dt>{t('fields.tehsil')}</dt>
                  <dd>{user.tehsil || '—'}</dd>
                </div>
                <div className="kv__item">
                  <dt>{t('fields.village')}</dt>
                  <dd>{user.village || '—'}</dd>
                </div>
                <div className="kv__item">
                  <dt>{t('admin.joined')}</dt>
                  <dd>{formatDate(user.createdAt)}</dd>
                </div>
                <div className="kv__item">
                  <dt>{t('admin.requestCount')}</dt>
                  <dd>{userRequests.length}</dd>
                </div>
              </dl>
              <div className="row wrap">
                <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>
                  {t('common.edit')}
                </Button>
                <Button variant={active ? 'danger' : 'primary'} icon={active ? PowerOff : Power} onClick={() => setConfirmStatus(true)}>
                  {active ? t('admin.deactivate') : t('admin.activate')}
                </Button>
              </div>
            </>
          ))}

        {tab === 'farm' && (
          <>
            <dl className="kv">
              <div className="kv__item">
                <dt>{t('fields.farmSize')}</dt>
                <dd>{t('format.acres', { value: user.farmSizeAcres ?? '—' })}</dd>
              </div>
              <div className="kv__item">
                <dt>{t('fields.primaryCrops')}</dt>
                <dd>{(user.primaryCrops ?? []).map(tv).join('، ') || '—'}</dd>
              </div>
            </dl>
            {user.farmLocation ? (
              <div className="location-picker" style={{ height: 240 }}>
                <MapContainer center={[user.farmLocation.lat, user.farmLocation.lng]} zoom={13} className="service-map" scrollWheelZoom={false}>
                  <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[user.farmLocation.lat, user.farmLocation.lng]} icon={farmIcon} />
                </MapContainer>
              </div>
            ) : (
              <p className="muted text-sm">{t('admin.noFarmLocation')}</p>
            )}
          </>
        )}

        {tab === 'wells' &&
          (userWells.length ? (
            <div className="stack">
              {userWells.map((tw) => (
                <TubeWellCard key={tw.id} tubeWell={tw} requestCount={requests.filter((r) => r.tubeWellId === tw.id).length} />
              ))}
            </div>
          ) : (
            <p className="muted text-sm">{t('admin.noWellsForOwner')}</p>
          ))}

        {tab === 'requests' && <RequestsTable requests={userRequests} onSelect={() => {}} columns={isFarmer ? ['tubeWell', 'owner'] : ['farmer', 'tubeWell']} />}
      </div>

      <ConfirmDialog
        open={confirmStatus}
        title={active ? t('admin.deactivateTitle') : t('admin.activateTitle')}
        message={t(active ? 'admin.deactivateMessage' : 'admin.activateMessage', { name: user.name })}
        confirmLabel={active ? t('admin.deactivate') : t('admin.activate')}
        confirmVariant={active ? 'danger' : 'primary'}
        onConfirm={toggleStatus}
        onCancel={() => setConfirmStatus(false)}
        loading={busy}
      />
    </Modal>
  );
}
