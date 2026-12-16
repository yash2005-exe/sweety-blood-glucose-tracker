import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiError } from '../services/api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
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
    const found = {};
    if (!values.email.trim()) found.email = 'Email is required.';
    else if (!EMAIL_RE.test(values.email.trim())) found.email = 'Please enter a valid email address.';
    if (!values.password) found.password = 'Password is required.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      toast.success('Welcome back!');
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      const { message, fields } = getApiError(err);
      setErrors(fields);
      setFormError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-4xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-ink-soft">Log in to see today’s readings.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5" aria-label="Log in">
        {formError && (
          <div role="alert" className="rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-sm font-medium text-blush-600">
            {formError}
          </div>
        )}
        <FormField label="Email" error={errors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" value={values.email} onChange={set('email')} placeholder="you@example.com" />}
        </FormField>
        <FormField label="Password" error={errors.password}>
          {(p) => <input {...p} type="password" autoComplete="current-password" value={values.password} onChange={set('password')} />}
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <button
        type="button"
        className="btn-soft mt-3 w-full"
        onClick={() => {
          setValues({ email: 'demo@sweety.com', password: 'SweetyDemo123!' });
          setErrors({});
          setFormError('');
        }}
      >
        Fill in demo account
      </button>

      <p className="mt-8 text-center text-sm text-ink-soft">
        New to Sweety?{' '}
        <Link to="/register" className="font-semibold text-lilac-700 hover:underline">Create an account</Link>
      </p>
    </>
  );
}
