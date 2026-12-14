
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { validateLogin } from '../lib/validators.js';
import { friendlyAuthError } from '../lib/authMessages.js';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';
import LampScene, { useLampScene } from '../components/lamp/LampScene.jsx';
import RegisterPage from './RegisterPage.jsx';
import '../styles/lamp-login.css';

function LoginForm() {
  const { showRegister } = useLampScene();
  const navigate = useNavigate();

  const {
  loading,
  session,
  signIn,
  signInWithGoogle,
  signInWithFacebook,
} = useAuth();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  console.log('FACEBOOK DEBUG:', {
  loading,
  hasSession: !!session,
  url: window.location.href,
});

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
  }

  async function handleGoogleSignIn() {
    setFormError('');
    setSubmitting(true);

    const { error } = await signInWithGoogle();

    if (error) {
      setFormError(friendlyAuthError(error));
      setSubmitting(false);
    }
  }

  
async function handleFacebookSignIn() {
  setFormError('');
  setSubmitting(true);

  const { error } = await signInWithFacebook();

  if (error) {
    setFormError(friendlyAuthError(error));
    setSubmitting(false);
  }
}

return (
  <div className="lamp-form-card">
    <p className="lamp-form-kicker">YOUR FARM. YOUR MARKET. ONE HUB.</p>
    <h1>Welcome back<span>.</span></h1>
    <p className="lamp-form-intro">
      Log in to continue to your AGRIHUB dashboard.
    </p>

    {formError && <Alert kind="error">{formError}</Alert>}

    <form onSubmit={handleSubmit} noValidate className="lamp-form-fields">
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

      <button type="submit" className="lamp-submit" disabled={submitting}>
        {submitting ? 'Logging in…' : 'Log in'} <span aria-hidden="true">↗</span>
      </button>
    </form>

    <button
      type="button"
      className="lamp-google-button"
      onClick={handleGoogleSignIn}
      disabled={submitting}
    >
      <svg
        className="lamp-google-icon"
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.9c-.58 2.96-2.26 5.48-4.74 7.17l7.73 6C44.4 37.97 46.98 31.85 46.98 24.55Z"/>
        <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"/>
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.81l-7.73-6c-2.15 1.45-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
      </svg>

      <span>
        {submitting ? 'Please wait…' : 'Continue with Google'}
      </span>
    </button>

    <button
  type="button"
  className="lamp-facebook-button"
  onClick={handleFacebookSignIn}
  disabled={submitting}
>
  <span className="lamp-facebook-icon" aria-hidden="true">f</span>
  <span>Continue with Facebook</span>
</button>

    <Link className="lamp-home-link" to="/">
      ← Back to homepage
    </Link>
  </div>
);
}


export default function LoginPage() {
  return (
    <LampScene
      registerContent={<RegisterPage embedded />}
    >
      <LoginForm />
    </LampScene>
  );
}
