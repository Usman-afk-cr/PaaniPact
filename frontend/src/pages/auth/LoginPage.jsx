import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';
import { Button, FormField, errorMessage } from '../../components/ui';
import { AuthLayout } from './AuthLayout';
import { ROLE_HOME, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useForm } from '../../hooks/useForm';
import { useAsync } from '../../hooks/useAsync';
import { authService } from '../../services/authService';
import { EMAIL_PATTERN, pattern, required } from '../../utils/validators';
import { ROLE_LABELS } from '../../utils/constants';
import { env } from '../../config/env';

const RULES = { email: [required(), pattern(EMAIL_PATTERN, 'Enter a valid email address')], password: [required()] };

/** Sends the user back to the page they wanted, if their role may see it. */
function destinationFor(user, from) {
  const home = ROLE_HOME[user.role];
  if (!from || from === '/login') return home;
  if (from === '/settings' || from.startsWith(`/${user.role}`)) return from;
  return home;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { login, loginAsDemo } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [demoBusy, setDemoBusy] = useState(null);
  // Demo accounts are returned only by the mock auth service (empty list in API mode).
  const demo = useAsync(() => authService.getDemoAccounts(), []);

  const { values, errors, submitting, handleChange, setFieldValue, handleSubmit, setValues } = useForm({ email: '', password: '', remember: true }, RULES);

  const afterLogin = (user) => {
    toast.success(`Welcome back, ${user.name}!`);
    navigate(destinationFor(user, location.state?.from), { replace: true });
  };

  const submit = handleSubmit(async (formValues) => {
    setFormError('');
    try {
      afterLogin(await login(formValues));
    } catch (err) {
      setFormError(errorMessage(err));
    }
  });

  const quickLogin = async (role) => {
    setDemoBusy(role);
    setFormError('');
    try {
      afterLogin(await loginAsDemo(role));
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setDemoBusy(null);
    }
  };

  return (
    <AuthLayout>
      <h2 className="auth__title">Log in</h2>
      <p className="auth__subtitle">Use the email address you registered with.</p>

      <form className="stack" onSubmit={submit} noValidate>
        <FormField label="Email address" required error={errors.email}>
          {(p) => (
            <input
              {...p}
              className="input"
              type="email"
              name="email"
              value={values.email}
              onChange={handleChange}
              autoComplete="email"
              placeholder="you@example.com"
            />
          )}
        </FormField>
        <FormField label="Password" required error={errors.password}>
          {(p) => (
            <div className="password-input">
              <input {...p} className="input" type={showPassword ? 'text' : 'password'} name="password" value={values.password} onChange={handleChange} autoComplete="current-password" />
              <button type="button" className="password-input__toggle" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          )}
        </FormField>
        <label className="checkbox">
          <input type="checkbox" name="remember" checked={values.remember} onChange={handleChange} />
          Keep me logged in on this device
        </label>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <Button type="submit" icon={LogIn} loading={submitting} className="btn--block">
          Log in
        </Button>
      </form>

      <p className="auth__switch">
        New to PaaniPact? <Link to="/register">Create an account</Link>
      </p>

      {env.useMockData && demo.data?.length > 0 && (
        <section className="demo-accounts" aria-label="Demo accounts">
          <p className="demo-accounts__title">Demo accounts (mock mode only)</p>
          <p className="text-xs muted">One click logs you in. Open another tab to run farmer and owner side by side.</p>
          <ul>
            {demo.data.map((account) => (
              <li key={account.role}>
                <button type="button" className="demo-account" onClick={() => quickLogin(account.role)} disabled={Boolean(demoBusy)}>
                  <span className={`avatar avatar--${account.role}`} aria-hidden="true">
                    {account.role === 'farmer' ? 'F' : 'TO'}
                  </span>
                  <span className="demo-account__body">
                    <span className="demo-account__role">{ROLE_LABELS[account.role]}</span>
                    <span className="demo-account__creds">
                      {account.phone} Â· {account.password}
                    </span>
                  </span>
                  <LogIn size={16} aria-hidden="true" />
                </button>
                <button type="button" className="link-btn demo-account__fill" onClick={() => setValues((v) => ({ ...v, email: account.email, password: account.password }))}>
                  Fill form
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="auth__register-cta">
        <Link to="/register?role=farmer" className="btn btn--secondary btn--md">
          <UserPlus size={16} aria-hidden="true" /> Register as farmer
        </Link>
        <Link to="/register?role=owner" className="btn btn--secondary btn--md">
          <UserPlus size={16} aria-hidden="true" /> Register as owner
        </Link>
      </div>
    </AuthLayout>
  );
}

