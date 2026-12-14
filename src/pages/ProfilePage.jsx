
import { useState } from 'react';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_LABEL } from '../auth/roles.js';
import { supabase } from '../lib/supabaseClient.js';
import { validateProfile } from '../lib/validators.js';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';
import PageHero from '../components/PageHero.jsx';
import './profile-page.css';

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const isFarmer = profile.role === 'farmer';

  const [values, setValues] = useState({
    fullName: profile.full_name || '',
    phone: profile.phone || '',
    address: profile.address || '',
    farmName: profile.farm_name || '',
    farmLocation: profile.farm_location || '',
  });

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ kind: '', text: '' });
  const [saving, setSaving] = useState(false);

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

    setMessage({ kind: '', text: '' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage({ kind: '', text: '' });

    const found = validateProfile(values, profile.role);
    setErrors(found);

    if (Object.keys(found).length > 0) return;

    const changes = {
      full_name: values.fullName.trim(),
      phone: values.phone.trim() || null,
      address: values.address.trim() || null,
    };

    if (isFarmer) {
      changes.farm_name = values.farmName.trim();
      changes.farm_location = values.farmLocation.trim();
    }

    setSaving(true);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(changes)
        .eq('id', profile.id)
        .select('id')
        .maybeSingle();

      if (error) {
        setMessage({
          kind: 'error',
          text: `Could not save your changes. ${error.message}`,
        });
      } else if (!data) {
        setMessage({
          kind: 'error',
          text: 'Your changes were not saved. Please try again.',
        });
      } else {
        await refreshProfile();
        setMessage({
          kind: 'success',
          text: 'Your profile was updated.',
        });
      }
    } catch (error) {
      setMessage({
        kind: 'error',
        text: 'Something went wrong while saving your profile. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  }

  const initials = (profile.full_name || 'AG')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <main className="profile-page">
      <PageHero
        eyebrow="AGRIHUB · ACCOUNT CENTER"
        title="My Profile"
        description="Manage your personal information, contact details, and account information."
        image="https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1800&q=85"
        imageAlt="Agricultural crops growing in a farm field"
      />

      <section className="profile-overview">
        <div className="profile-avatar">
          {initials || 'AG'}
        </div>

        <div className="profile-overview-info">
          <h2>{profile.full_name || 'Your Name'}</h2>
          <p>{profile.email}</p>
          <span className="profile-role">
            {ROLE_LABEL[profile.role] || profile.role}
          </span>
        </div>

        <div className="profile-account-status">
          <span className="profile-status-dot" />
          Account information
        </div>
      </section>

      <div className="profile-content-grid">
        <aside className="profile-side-card">
          <div className="profile-side-icon">♙</div>
          <h3>Personal information</h3>
          <p>
            Keep your contact information updated so your AGRIHUB
            account details remain accurate.
          </p>

          <div className="profile-side-divider" />

          <div className="profile-side-detail">
            <span>ACCOUNT EMAIL</span>
            <strong>{profile.email}</strong>
          </div>

          <div className="profile-side-detail">
            <span>ACCOUNT ROLE</span>
            <strong>
              {ROLE_LABEL[profile.role] || profile.role}
            </strong>
          </div>

          <p className="profile-side-note">
            Your email and role can only be changed by an administrator.
          </p>
        </aside>

        <form
          className="profile-form-card"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="profile-form-heading">
            <div>
              <p className="profile-eyebrow">YOUR DETAILS</p>
              <h2>Contact information</h2>
              <p>Update the information associated with your account.</p>
            </div>
            <span className="profile-form-icon">✎</span>
          </div>

          {message.text && (
            <div className="profile-alert">
              <Alert kind={message.kind}>{message.text}</Alert>
            </div>
          )}

          <div className="profile-form-section">
            <h3>Personal details</h3>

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
              id="phone"
              label="Phone number"
              type="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={handleChange}
              error={errors.phone}
            />

            <FormField
              id="address"
              label="Address"
              as="textarea"
              rows={3}
              hint="Only you and administrators can see this address."
              value={values.address}
              onChange={handleChange}
            />
          </div>

          {isFarmer && (
            <div className="profile-form-section profile-farm-section">
              <div className="profile-section-title">
                <div>
                  <h3>Farm information</h3>
                  <p>Details about your agricultural farm.</p>
                </div>
                <span aria-hidden="true">🌱</span>
              </div>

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
                value={values.farmLocation}
                onChange={handleChange}
                error={errors.farmLocation}
                required
              />
            </div>
          )}

          <div className="profile-form-footer">
            <p>
              <span aria-hidden="true">●</span>
              Your changes are saved to your account.
            </p>

            <button
              type="submit"
              className="profile-save-button"
              disabled={saving}
            >
              {saving ? 'Saving changes...' : 'Save changes'}
              {!saving && <span aria-hidden="true">→</span>}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
