import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { validateLogin } from '../lib/validators.js';
import { friendlyAuthError } from '../lib/authMessages.js';
import Logo from '../components/Logo.jsx';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';

export default function LoginPage() {
  const { loading, session, signIn } = useAuth();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Go to the dashboard for the user's role.
  if (!loading && session) {
    return <Navigate to="/app" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const found = validateLogin(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    setSubmitting(true);
    const { error } = await signIn(values.email, values.password);
    if (error) {
      setFormError(friendlyAuthError(error));
      setSubmitting(false);
    }
    // On success the auth provider receives the new session and this page redirects.
  }

  return (
    <div className="auth-page">
      <div className="card card-narrow stack">
        <Link to="/" className="brand-link" aria-label="AGRIHUB home">
          <Logo />
        </Link>
        <div>
          <h1 className="h2">Welcome back</h1>
          <p className="muted">Log in to continue to your dashboard.</p>
        </div>

        {formError && <Alert kind="error">{formError}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="stack">
          <FormField
            id="email"
            label="Email address"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            error={errors.email}
            required
          />
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            required
          />
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="muted center-text">
          New to AGRIHUB? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
