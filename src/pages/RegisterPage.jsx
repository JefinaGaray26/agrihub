
import { useContext, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { validateRegistration } from '../lib/validators.js';
import { friendlyAuthError } from '../lib/authMessages.js';
import Logo from '../components/Logo.jsx';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';
import { LampSceneContext } from '../components/lamp/lampSceneContext.js';
import './register.css';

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

export default function RegisterPage({ embedded = false }) {
  const lampScene = useContext(LampSceneContext);
  const { loading, session, signUp } = useAuth();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isFarmer = values.role === 'farmer';

  if (!loading && session) {
    return <Navigate to="/app" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,
    }));

    setFormError('');
  }

  function handleRoleChange(event) {
    const { value } = event.target;

    setValues((previous) => ({
      ...previous,
      role: value,
    }));

    setErrors((previous) => ({
      ...previous,
      farmName: undefined,
      farmLocation: undefined,
    }));

    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setFormError('');
    setNotice('');

    const found = validateRegistration(values);
    setErrors(found);

    if (Object.keys(found).length > 0) {
      setFormError(
        'Please fix the highlighted fields and try again.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await signUp(values);

      if (error) {
        setFormError(friendlyAuthError(error));
        return;
      }

      if (!data?.session) {
        setNotice(
          'Account created. Check your email to confirm your address, then log in.'
        );
      }
    } catch (error) {
      setFormError(friendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  const registrationCard = (
    <div className="register-card">
      <div className="register-card-heading">
        <span className="register-card-kicker">
          CREATE YOUR ACCOUNT
        </span>

        <h2>Join AGRIHUB</h2>

        <p>
          Create an account to get started with your
          agricultural journey.
        </p>
      </div>

      {formError && (
        <Alert kind="error">{formError}</Alert>
      )}

      {notice && (
        <Alert kind="success">{notice}</Alert>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="register-form"
      >
        <fieldset className="register-role-picker">
          <legend>I want to join as</legend>

          <div className="register-role-options">
            <label
              className={`register-role-option ${
                !isFarmer ? 'selected' : ''
              }`}
            >
              <input
                type="radio"
                name="role"
                value="customer"
                checked={values.role === 'customer'}
                onChange={handleRoleChange}
              />

              <span className="register-role-icon">🛒</span>

              <span className="register-role-copy">
                <strong>Customer</strong>
                <small>Buy fresh produce</small>
              </span>

              <span className="register-role-check">✓</span>
            </label>

            <label
              className={`register-role-option ${
                isFarmer ? 'selected' : ''
              }`}
            >
              <input
                type="radio"
                name="role"
                value="farmer"
                checked={isFarmer}
                onChange={handleRoleChange}
              />

              <span className="register-role-icon">🌱</span>

              <span className="register-role-copy">
                <strong>Farmer</strong>
                <small>Sell your harvest</small>
              </span>

              <span className="register-role-check">✓</span>
            </label>
          </div>
        </fieldset>

        <div className="register-fields">
          <FormField
            id="fullName"
            label="Full name"
            autoComplete="name"
            placeholder="Enter your full name"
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
            placeholder="you@example.com"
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
            placeholder="Enter your phone number"
            value={values.phone}
            onChange={handleChange}
            error={errors.phone}
          />
        </div>

        <div
          className={`register-farm-section ${
            isFarmer ? 'is-visible' : 'is-hidden'
          }`}
          aria-hidden={!isFarmer}
          inert={!isFarmer}
        >
          <div className="register-farm-heading">
            <span>🌾</span>

            <div>
              <strong>Farm information</strong>
              <small>
                Tell customers about your farm.
              </small>
            </div>
          </div>

          <div className="register-fields">
            <FormField
              id="farmName"
              label="Farm name"
              placeholder="Enter your farm name"
              value={values.farmName}
              onChange={handleChange}
              error={errors.farmName}
              required={isFarmer}
            />

            <FormField
              id="farmLocation"
              label="Farm location"
              hint="Barangay, municipality or province, shown to customers."
              placeholder="Enter your farm location"
              value={values.farmLocation}
              onChange={handleChange}
              error={errors.farmLocation}
              required={isFarmer}
            />
          </div>
        </div>

        <div className="register-fields">
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a password"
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
            placeholder="Enter your password again"
            value={values.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            required
          />
        </div>

        <button
          type="submit"
          className="register-submit"
          disabled={submitting}
        >
          {submitting
            ? 'Creating account...'
            : 'Create account'}

          {!submitting && (
            <span aria-hidden="true">→</span>
          )}
        </button>
      </form>

      <div className="register-login">
        <p>
          Already registered?{' '}
          {embedded && lampScene ? (
            <button
              type="button"
              className="register-switch-login"
              onClick={lampScene.showLogin}
            >
              Log in
            </button>
          ) : (
            <Link to="/login">Log in</Link>
          )}
        </p>
      </div>

      {!embedded && (
        <Link to="/" className="register-home">
          ← Back to homepage
        </Link>
      )}
    </div>
  );

  if (embedded) {
    return (
      <div className="register-page register-embedded">
        {registrationCard}
      </div>
    );
  }

  return (
    <main className="register-page">
      <div
        className="register-background-glow register-glow-one"
        aria-hidden="true"
      />

      <div
        className="register-background-glow register-glow-two"
        aria-hidden="true"
      />

      <div className="register-layout">
        <section className="register-intro">
          <Link
            to="/"
            className="register-brand"
            aria-label="AGRIHUB home"
          >
            <Logo />
          </Link>

          <div className="register-intro-content">
            <span className="register-kicker">
              <span className="register-kicker-dot" />
              GROW WITH AGRIHUB
            </span>

            <h1>
              Be part of a
              <span> better harvest.</span>
            </h1>

            <p>
              Connect with local agriculture. Buy fresh produce,
              manage your harvest, and bring your farm closer to
              customers.
            </p>

            <div className="register-benefits">
              <div className="register-benefit">
                <span className="register-benefit-icon">01</span>
                <div>
                  <strong>One agricultural community</strong>
                  <small>
                    Farmers and customers in one platform.
                  </small>
                </div>
              </div>

              <div className="register-benefit">
                <span className="register-benefit-icon">02</span>
                <div>
                  <strong>Simple and organized</strong>
                  <small>
                    Manage accounts and agricultural products.
                  </small>
                </div>
              </div>

              <div className="register-benefit">
                <span className="register-benefit-icon">03</span>
                <div>
                  <strong>Built for local agriculture</strong>
                  <small>
                    Support local farms and fresh produce.
                  </small>
                </div>
              </div>
            </div>
          </div>

          <p className="register-intro-footer">
            YOUR FARM. YOUR MARKET. ONE HUB.
          </p>
        </section>

        <section className="register-form-section">
          {registrationCard}
        </section>
      </div>
    </main>
  );
}
