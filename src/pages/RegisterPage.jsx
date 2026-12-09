import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { validateRegistration } from '../lib/validators.js';
import { friendlyAuthError } from '../lib/authMessages.js';
import Logo from '../components/Logo.jsx';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';

const INITIAL_VALUES = {
  role: 'customer',
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  farmName: '',
  farmLocation: '',
};

export default function RegisterPage() {
  const { loading, session, signUp } = useAuth();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    setNotice('');

    const found = validateRegistration(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields and try again.');
      return;
    }

    setSubmitting(true);
    const { data, error } = await signUp(values);
    if (error) {
      setFormError(friendlyAuthError(error));
      setSubmitting(false);
      return;
    }
    if (!data.session) {
      // Only happens when email confirmation is switched ON in Supabase.
      setNotice('Account created. Check your email to confirm your address, then log in.');
      setSubmitting(false);
    }
    // Otherwise the auth provider receives the new session and this page redirects.
  }

  const isFarmer = values.role === 'farmer';

  return (
    <div className="auth-page">
      <div className="card card-form stack">
        <Link to="/" className="brand-link" aria-label="AGRIHUB home">
          <Logo />
        </Link>
        <div>
          <h1 className="h2">Create your account</h1>
          <p className="muted">Join as a customer to buy, or as a farmer to sell.</p>
        </div>

        {formError && <Alert kind="error">{formError}</Alert>}
        {notice && <Alert kind="success">{notice}</Alert>}

        <form onSubmit={handleSubmit} noValidate className="stack">
          <fieldset className="role-picker">
            <legend>I want to join as</legend>
            <label className={values.role === 'customer' ? 'role-option is-selected' : 'role-option'}>
              <input
                type="radio"
                name="role"
                value="customer"
                checked={values.role === 'customer'}
                onChange={handleChange}
              />
              <span>
                <strong>Customer</strong>
                <small>Buy produce from local farms</small>
              </span>
            </label>
            <label className={isFarmer ? 'role-option is-selected' : 'role-option'}>
              <input
                type="radio"
                name="role"
                value="farmer"
                checked={isFarmer}
                onChange={handleChange}
              />
              <span>
                <strong>Farmer</strong>
                <small>Sell and manage your harvest</small>
              </span>
            </label>
          </fieldset>

          <FormField
            id="fullName"
            label="Full name"
            autoComplete="name"
            value={values.fullName}
            onChange={handleChange}
            error={errors.fullName}
            required
          />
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
            id="phone"
            label="Phone number (optional)"
            type="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={handleChange}
            error={errors.phone}
          />

          {isFarmer && (
            <div className="stack farm-fields">
              <FormField
                id="farmName"
                label="Farm name"
                value={values.farmName}
                onChange={handleChange}
                error={errors.farmName}
                required
              />
              <FormField
                id="farmLocation"
                label="Farm location"
                hint="Barangay, municipality or province, shown to customers."
                value={values.farmLocation}
                onChange={handleChange}
                error={errors.farmLocation}
                required
              />
            </div>
          )}

          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters."
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            required
          />
          <FormField
            id="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            required
          />

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="muted center-text">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
