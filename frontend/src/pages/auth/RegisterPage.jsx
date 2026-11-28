import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Droplets, Sprout, UserPlus } from 'lucide-react';
import { Button, FormField, SegmentedControl, SelectInput, errorMessage } from '../../components/ui';
import { LocationPicker } from '../../components/map/LocationPicker';
import { AuthLayout } from './AuthLayout';
import { ROLE_HOME, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { PRESET_LOCATIONS, TEHSILS } from '../../utils/constants';
import { EMAIL_PATTERN, PHONE_MESSAGE, PHONE_PATTERN, formatPhoneInput, matchesField, maxLength, maxNumber, minLength, minNumber, pattern, required } from '../../utils/validators';
import { env } from '../../config/env';

const COMMON = { name: '', phone: '', email: '', password: '', confirmPassword: '', district: 'Faisalabad', tehsil: '', village: '' };
const FARMER_EXTRA = { farmLocation: null, farmSizeAcres: '' };

const COMMON_RULES = {
  name: [required(), minLength(3), maxLength(60)],
  phone: [required(), pattern(PHONE_PATTERN, PHONE_MESSAGE)],
  email: [required(), pattern(EMAIL_PATTERN, 'Enter a valid email address')],
  password: [required(), minLength(8)],
  confirmPassword: [required(), matchesField('password', 'Passwords do not match')],
  district: [required()],
  tehsil: [required(), maxLength(40)],
  village: [required(), maxLength(60)],
};

const FARMER_RULES = {
  ...COMMON_RULES,
  farmLocation: [required('Pick your farm location on the map')],
  farmSizeAcres: [required(), minNumber(0.5), maxNumber(10000)],
};

/**
 * Registration for farmers and tubewell owners (choose with the tabs or ?role=owner).
 * After registering, the user is logged in and taken to their dashboard.
 */
export default function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const role = searchParams.get('role') === 'owner' ? 'owner' : 'farmer';

  return (
    <AuthLayout wide>
      <h2 className="auth__title">Create your account</h2>
      <p className="auth__subtitle">Choose how you will use PaaniPact.</p>

      <SegmentedControl
        label="Register as"
        value={role}
        onChange={(r) => setSearchParams({ role: r }, { replace: true })}
        options={[
          { value: 'farmer', label: 'Farmer', icon: Sprout },
          { value: 'owner', label: 'Tubewell owner', icon: Droplets },
        ]}
      />
      <p className="text-sm muted register-role-hint">
        {role === 'farmer' ? 'Find tubewells, book irrigation slots, join water-sharing sessions.' : 'Register your tubewells, publish free time slots and manage booking requests.'}
      </p>

      {/* key={role}: switching tabs starts a fresh form with the right fields */}
      <RegisterForm key={role} role={role} />

      <p className="auth__switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

/** The actual form â€“ farmer forms include farm location and size. */
function RegisterForm({ role }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { register } = useAuth();
  const isFarmer = role === 'farmer';
  const [formError, setFormError] = useState('');
  const initial = useMemo(() => (isFarmer ? { ...COMMON, ...FARMER_EXTRA } : COMMON), [isFarmer]);
  const { values, errors, submitting, handleChange, setFieldValue, handleSubmit } = useForm(initial, isFarmer ? FARMER_RULES : COMMON_RULES);

  const districtCenter = PRESET_LOCATIONS.find((p) => p.name === values.district);

  const submit = handleSubmit(async ({ confirmPassword: _c, ...formValues }) => {
    setFormError('');
    try {
      const data = { ...formValues, role, ...(isFarmer ? { farmLocation: { ...formValues.farmLocation, label: formValues.village } } : {}) };
      const user = await register(data);
      toast.success(`Account created. Welcome, ${user.name}!`);
      navigate(ROLE_HOME[user.role], { replace: true });
    } catch (err) {
      setFormError(errorMessage(err));
    }
  });

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <p className="form-section field--full">Account</p>
      <FormField label="Full name" required error={errors.name}>
        {(p) => <input {...p} className="input" name="name" value={values.name} onChange={handleChange} autoComplete="name" />}
      </FormField>
      <FormField label="Mobile number" required error={errors.phone} hint="03XX-XXXXXXX">
        {(p) => (
          <input {...p} className="input" type="tel" inputMode="numeric" name="phone" maxLength={12} placeholder="03XX-XXXXXXX" value={values.phone} onChange={(e) => setFieldValue('phone', formatPhoneInput(e.target.value))} autoComplete="tel" />
        )}
      </FormField>
      <FormField label="Email" required error={errors.email}>
        {(p) => <input {...p} className="input" type="email" name="email" value={values.email} onChange={handleChange} autoComplete="email" />}
      </FormField>
      <div className="field" aria-hidden="true" />
      <FormField label="Password" required error={errors.password} hint="At least 8 characters">
        {(p) => <input {...p} className="input" type="password" name="password" value={values.password} onChange={handleChange} autoComplete="new-password" />}
      </FormField>
      <FormField label="Confirm password" required error={errors.confirmPassword}>
        {(p) => <input {...p} className="input" type="password" name="confirmPassword" value={values.confirmPassword} onChange={handleChange} autoComplete="new-password" />}
      </FormField>

      <p className="form-section field--full">Location</p>
      <FormField label="District" required error={errors.district}>
        {(p) => <SelectInput {...p} name="district" value={values.district} onChange={handleChange} options={PRESET_LOCATIONS.map((l) => l.name)} />}
      </FormField>
      <FormField label="Tehsil" required error={errors.tehsil}>
        {(p) => (
          <>
            <input {...p} className="input" name="tehsil" value={values.tehsil} onChange={handleChange} list="tehsil-options" placeholder="Choose or type" />
            <datalist id="tehsil-options">
              {(TEHSILS[values.district] ?? []).map((tehsil) => (
                <option key={tehsil} value={tehsil} />
              ))}
            </datalist>
          </>
        )}
      </FormField>
      <FormField label="Village / Chak" required error={errors.village} className="field--full">
        {(p) => <input {...p} className="input" name="village" value={values.village} onChange={handleChange} placeholder="e.g. Chak 208 RB" />}
      </FormField>

      {isFarmer && (
        <>
          <p className="form-section field--full">Farm</p>
          <FormField label="Farm location" required error={errors.farmLocation} hint="Used to show the distance to tubewells." className="field--full">
            {() => <LocationPicker value={values.farmLocation} onChange={(point) => setFieldValue('farmLocation', point)} center={districtCenter} invalid={Boolean(errors.farmLocation)} />}
          </FormField>
          <FormField label="Farm size (acres)" required error={errors.farmSizeAcres}>
            {(p) => <input {...p} className="input" type="number" min="0" step="0.5" name="farmSizeAcres" value={values.farmSizeAcres} onChange={handleChange} />}
          </FormField>
        </>
      )}

      {formError && (
        <p className="form-error field--full" role="alert">
          {formError}
        </p>
      )}
      {env.useMockData && <p className="text-xs muted field--full">Demo mode: the account is saved only in this browser.</p>}
      <div className="field--full">
        <Button type="submit" icon={UserPlus} loading={submitting} className="btn--block">
          {isFarmer ? 'Create farmer account' : 'Create owner account'}
        </Button>
      </div>
    </form>
  );
}

