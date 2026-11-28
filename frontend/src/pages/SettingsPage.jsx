import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Database, KeyRound, Moon, Palette, RotateCcw, Save, SlidersHorizontal, Sun, User } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, FormField, PageHeader, SelectInput, Toggle, errorMessage } from '../components/ui';
import { LocationPicker } from '../components/map/LocationPicker';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useForm } from '../hooks/useForm';
import { authService } from '../services/authService';
import { demoService } from '../services/demoService';
import { env } from '../config/env';
import { PRESET_LOCATIONS, ROLE_LABELS, TEHSILS } from '../utils/constants';
import { EMAIL_PATTERN, PHONE_MESSAGE, PHONE_PATTERN, formatPhoneInput, matchesField, maxLength, maxNumber, minLength, minNumber, pattern, required } from '../utils/validators';
import { initials } from '../utils/format';
import './SettingsPage.css';

const BASE_RULES = {
  name: [required(), maxLength(60)],
  phone: [required(), pattern(PHONE_PATTERN, PHONE_MESSAGE)],
  email: [pattern(EMAIL_PATTERN, 'Enter a valid email address')],
  district: [required()],
  tehsil: [maxLength(40)],
  village: [maxLength(60)],
};
const FARMER_RULES = { ...BASE_RULES, farmSizeAcres: [required(), minNumber(0.5), maxNumber(10000)] };
const PASSWORD_RULES = { currentPassword: [required()], newPassword: [required(), minLength(6)], confirm: [required(), matchesField('newPassword', 'Passwords do not match')] };

function ProfileForm({ user, onSave }) {
  const isFarmer = user.role === 'farmer';
  const initial = useMemo(
    () => ({
      name: user.name,
      phone: user.phone,
      email: user.email ?? '',
      district: user.district ?? '',
      tehsil: user.tehsil ?? '',
      village: user.village ?? '',
      ...(isFarmer ? { farmLocation: user.farmLocation ?? null, farmSizeAcres: user.farmSizeAcres ?? '' } : {}),
    }),
    [user, isFarmer],
  );
  const { values, errors, submitting, handleChange, setFieldValue, handleSubmit, reset } = useForm(initial, isFarmer ? FARMER_RULES : BASE_RULES);
  // Reset only when the saved profile really changed (not on every background refresh).
  const initialKey = JSON.stringify(initial);
  useEffect(() => reset(JSON.parse(initialKey)), [initialKey, reset]);

  const submit = handleSubmit((formValues) =>
    onSave({
      ...formValues,
      ...(isFarmer ? { farmSizeAcres: Number(formValues.farmSizeAcres), farmLocation: formValues.farmLocation ? { ...formValues.farmLocation, label: formValues.village } : null } : {}),
    }),
  );

  return (
    <form onSubmit={submit} noValidate>
      <div className="profile-summary">
        <span className={`avatar avatar--lg avatar--${user.role}`} aria-hidden="true">
          {initials(values.name || user.name)}
        </span>
        <div>
          <p className="fw-600">{user.name}</p>
          <p className="text-sm muted">
            <Badge value={user.role}>{ROLE_LABELS[user.role]}</Badge> {user.village ? `· ${user.village}, ${user.district}` : ''}
          </p>
        </div>
      </div>
      <div className="form-grid">
        <FormField label="Full name" required error={errors.name}>
          {(p) => <input {...p} className="input" name="name" value={values.name} onChange={handleChange} autoComplete="name" />}
        </FormField>
        <FormField label="Mobile number" required error={errors.phone}>
          {(p) => <input {...p} className="input" type="tel" inputMode="numeric" maxLength={12} name="phone" value={values.phone} onChange={(e) => setFieldValue('phone', formatPhoneInput(e.target.value))} placeholder="03XX-XXXXXXX" />}
        </FormField>
        <FormField label="Email" error={errors.email} hint="Optional">
          {(p) => <input {...p} className="input" type="email" name="email" value={values.email} onChange={handleChange} />}
        </FormField>
        <FormField label="District" required error={errors.district}>
          {(p) => <SelectInput {...p} name="district" value={values.district} onChange={handleChange} options={PRESET_LOCATIONS.map((l) => l.name)} placeholder="Select district" />}
        </FormField>
        <FormField label="Tehsil" error={errors.tehsil}>
          {(p) => (
            <>
              <input {...p} className="input" name="tehsil" value={values.tehsil} onChange={handleChange} list="settings-tehsils" />
              <datalist id="settings-tehsils">
                {(TEHSILS[values.district] ?? []).map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </>
          )}
        </FormField>
        <FormField label="Village / Chak" error={errors.village}>
          {(p) => <input {...p} className="input" name="village" value={values.village} onChange={handleChange} />}
        </FormField>
        {isFarmer && (
          <>
            <FormField label="Farm size (acres)" required error={errors.farmSizeAcres}>
              {(p) => <input {...p} className="input" type="number" step="0.5" name="farmSizeAcres" value={values.farmSizeAcres} onChange={handleChange} />}
            </FormField>
            <FormField label="Farm location" hint="Used to calculate distances to tubewells." className="field--full">
              {() => <LocationPicker value={values.farmLocation} onChange={(point) => setFieldValue('farmLocation', point)} center={PRESET_LOCATIONS.find((l) => l.name === values.district)} height={220} />}
            </FormField>
          </>
        )}
      </div>
      <div className="settings-actions">
        <Button variant="secondary" onClick={() => reset(initial)} disabled={submitting}>
          Discard changes
        </Button>
        <Button type="submit" icon={Save} loading={submitting}>
          Save profile
        </Button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const { values, errors, submitting, handleChange, handleSubmit, reset } = useForm({ currentPassword: '', newPassword: '', confirm: '' }, PASSWORD_RULES);
  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await authService.changePassword({ currentPassword, newPassword });
      toast.success('Password changed.');
      reset();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  });
  return (
    <form onSubmit={submit} noValidate className="stack">
      <FormField label="Current password" required error={errors.currentPassword}>
        {(p) => <input {...p} className="input" type="password" name="currentPassword" value={values.currentPassword} onChange={handleChange} autoComplete="current-password" />}
      </FormField>
      <FormField label="New password" required error={errors.newPassword} hint="At least 6 characters">
        {(p) => <input {...p} className="input" type="password" name="newPassword" value={values.newPassword} onChange={handleChange} autoComplete="new-password" />}
      </FormField>
      <FormField label="Confirm new password" required error={errors.confirm}>
        {(p) => <input {...p} className="input" type="password" name="confirm" value={values.confirm} onChange={handleChange} autoComplete="new-password" />}
      </FormField>
      <div>
        <Button type="submit" variant="secondary" icon={KeyRound} loading={submitting}>
          Change password
        </Button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { user, preferences, updateProfile, updatePreferences } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const { hash } = useLocation();
  const [resetOpen, setResetOpen] = useState(false);
  const isFarmer = user.role === 'farmer';

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  const saveProfile = async (values) => {
    try {
      await updateProfile(values);
      toast.success('Profile saved.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const savePreference = async (changes) => {
    try {
      await updatePreferences(changes);
      toast.success('Preferences saved.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const notificationOptions = [
    { key: 'notifyBookings', label: 'Booking updates', description: isFarmer ? 'When an owner accepts or rejects your request.' : 'When a farmer sends or cancels a request.' },
    { key: 'notifySharing', label: 'Water sharing', description: 'Session approvals, new participants and FairTurn schedules.' },
    ...(isFarmer ? [{ key: 'notifyWeather', label: 'Weather alerts', description: 'Rain, fog and frost warnings.' }] : []),
  ];

  return (
    <div className="page settings">
      <PageHeader title="Profile & Settings" description="Your account details, preferences and appearance." />

      <div className="settings__layout">
        <div className="stack" style={{ gap: 'var(--space-6)' }}>
          <Card title="Profile" subtitle="Shown to owners/farmers you interact with." icon={User} id="profile">
            <ProfileForm user={user} onSave={saveProfile} />
          </Card>

          <Card title="Preferences" icon={SlidersHorizontal} id="preferences">
            <div className="settings-list">
              <p className="settings-list__heading">Notifications</p>
              {notificationOptions.map((o) => (
                <Toggle key={o.key} label={o.label} description={o.description} checked={preferences?.[o.key] ?? true} onChange={(e) => savePreference({ [o.key]: e.target.checked })} />
              ))}
              {isFarmer && (
                <>
                  <p className="settings-list__heading">Map</p>
                  <label className="toggle">
                    <span className="toggle__text">
                      <span className="toggle__label">Default search radius</span>
                      <span className="toggle__description">Used when you open Find Tubewells.</span>
                    </span>
                    <select className="input settings-select" value={preferences?.defaultRadiusKm ?? 15} onChange={(e) => savePreference({ defaultRadiusKm: Number(e.target.value) })}>
                      {[5, 10, 15, 25, 50].map((r) => (
                        <option key={r} value={r}>
                          {r} km
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="stack" style={{ gap: 'var(--space-6)' }}>
          <Card title="Appearance" icon={Palette} id="appearance">
            <div className="theme-options" role="radiogroup" aria-label="Theme">
              {[
                { value: 'light', icon: Sun, label: 'Light' },
                { value: 'dark', icon: Moon, label: 'Dark' },
              ].map(({ value, icon: Icon, label }) => (
                <button key={value} type="button" role="radio" aria-checked={theme === value} className={`theme-option ${theme === value ? 'theme-option--active' : ''}`} onClick={() => setTheme(value)}>
                  <span className={`theme-preview theme-preview--${value}`} aria-hidden="true">
                    <span className="theme-preview__side" />
                    <span className="theme-preview__main">
                      <span className="theme-preview__bar" />
                      <span className="theme-preview__card" />
                      <span className="theme-preview__card theme-preview__card--short" />
                    </span>
                  </span>
                  <span className="theme-option__label">
                    <Icon size={15} aria-hidden="true" /> {label}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card title="Password" icon={KeyRound}>
            <PasswordForm />
          </Card>

          <Card title="Data source" icon={Database}>
            <dl className="kv kv--single">
              <div className="kv__item">
                <dt>Mode</dt>
                <dd>{env.useMockData ? 'Demo (mock data in this browser)' : 'Live API'}</dd>
              </div>
              <div className="kv__item">
                <dt>API base URL</dt>
                <dd className="mono">{env.apiBaseUrl}</dd>
              </div>
            </dl>
            <p className="text-xs muted" style={{ margin: 'var(--space-3) 0' }}>
              Set VITE_USE_MOCK_DATA and VITE_API_BASE_URL in the .env file. {env.useMockData ? 'The backend is not contacted in demo mode.' : ''}
            </p>
            {demoService.isMock && (
              <Button variant="secondary" icon={RotateCcw} onClick={() => setResetOpen(true)}>
                Reset demo data
              </Button>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset demo data?"
        message="All bookings, tubewells and other changes made in this browser are replaced by the original sample data."
        confirmLabel="Reset"
        onConfirm={() => {
          demoService.resetDemoData();
          window.location.reload();
        }}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
