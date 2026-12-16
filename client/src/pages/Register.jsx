import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiError } from '../services/api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration({ name, email, password, confirmPassword }) {
  const e = {};
  if (name.trim().length < 2) e.name = 'Full name must be at least 2 characters.';
  if (!email.trim()) e.email = 'Email is required.';
  else if (!EMAIL_RE.test(email.trim())) e.email = 'Please enter a valid email address.';
  if (password.length < 8) e.password = 'Password must be at least 8 characters.';
  else if (!/[a-z]/.test(password)) e.password = 'Password must include a lowercase letter.';
  else if (!/[A-Z]/.test(password)) e.password = 'Password must include an uppercase letter.';
  else if (!/\d/.test(password)) e.password = 'Password must include a number.';
  if (!confirmPassword) e.confirmPassword = 'Please confirm your password.';
  else if (confirmPassword !== password) e.confirmPassword = 'Passwords do not match.';
  return e;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError('');
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateRegistration(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      toast.success('Your account is ready. Welcome to Sweety!');
      navigate('/', { replace: true });
    } catch (err) {
      const { message, fields } = getApiError(err);
      setErrors(fields);
      if (!Object.keys(fields).length) setFormError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-4xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-2 text-ink-soft">It takes less than a minute.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5" aria-label="Register">
        {formError && (
          <div role="alert" className="rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-sm font-medium text-blush-600">
            {formError}
          </div>
        )}
        <FormField label="Full name" error={errors.name}>
          {(p) => <input {...p} type="text" autoComplete="name" value={values.name} onChange={set('name')} />}
        </FormField>
        <FormField label="Email" error={errors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" value={values.email} onChange={set('email')} placeholder="you@example.com" />}
        </FormField>
        <FormField label="Password" error={errors.password} hint="At least 8 characters with upper-case, lower-case and a number.">
          {(p) => <input {...p} type="password" autoComplete="new-password" value={values.password} onChange={set('password')} />}
        </FormField>
        <FormField label="Confirm password" error={errors.confirmPassword}>
          {(p) => <input {...p} type="password" autoComplete="new-password" value={values.confirmPassword} onChange={set('confirmPassword')} />}
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-lilac-700 hover:underline">Log in</Link>
      </p>
    </>
  );
}
