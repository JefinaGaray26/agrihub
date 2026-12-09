import { useState } from 'react';
import { useAuth } from '../auth/useAuth.js';
import { ROLE_LABEL } from '../auth/roles.js';
import { supabase } from '../lib/supabaseClient.js';
import { validateProfile } from '../lib/validators.js';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';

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
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setMessage({ kind: '', text: '' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage({ kind: '', text: '' });

    const found = validateProfile(values, profile.role);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    // Only safe columns are sent. role, is_active and email are never part of this update.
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
    const { data, error } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', profile.id)
      .select('id')
      .maybeSingle();

    if (error) {
      setMessage({ kind: 'error', text: `Could not save your changes. ${error.message}` });
    } else if (!data) {
      setMessage({ kind: 'error', text: 'Your changes were not saved. Please try again.' });
    } else {
      await refreshProfile();
      setMessage({ kind: 'success', text: 'Your profile was updated.' });
    }
    setSaving(false);
  }

  return (
    <div className="stack-lg">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="h1">My profile</h1>
      </div>

      <div className="card stack">
        <h2 className="h3">Sign-in details</h2>
        <dl className="detail-list">
          <div>
            <dt>Email</dt>
            <dd>{profile.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{ROLE_LABEL[profile.role]}</dd>
          </div>
        </dl>
        <p className="muted">Your email and role can only be changed by an administrator.</p>
      </div>

      <form className="card stack" onSubmit={handleSubmit} noValidate>
        <h2 className="h3">Contact details</h2>
        {message.text && <Alert kind={message.kind}>{message.text}</Alert>}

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

        {isFarmer && (
          <>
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
          </>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
