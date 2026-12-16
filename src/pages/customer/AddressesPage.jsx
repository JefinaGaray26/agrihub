
import { useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import FormField from '../../components/FormField.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import MapLocationPicker from '../../components/MapLocationPicker.jsx';
import {
  listMyAddresses,
  removeMyAddress,
  saveMyAddress,
  setDefaultAddress,
} from '../../lib/orderData.js';
import { formatDateTime } from '../../lib/format.js';
import { validateCoordinatePair } from '../../lib/orderRules.js';
import { useLoad } from '../../lib/useLoad.js';
import './addresses-page.css';

const EMPTY = {
  label: 'Home',
  recipient_name: '',
  phone: '',
  province: '',
  city_municipality: '',
  barangay: '',
  street_address: '',
  latitude: '',
  longitude: '',
  is_default: false,
};

export default function AddressesPage() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useLoad(listMyAddresses, []);

  const [values, setValues] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  function startEdit(address) {
    setValues({
      ...address,
      latitude: address.latitude ?? '',
      longitude: address.longitude ?? '',
    });
    setEditing(true);
    setMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setValues(EMPTY);
    setEditing(false);
  }

  async function submit(event) {
    event.preventDefault();
    setMessage(null);

    const coordinateError = validateCoordinatePair(
      values.latitude,
      values.longitude,
    );

    if (coordinateError) {
      return setMessage({
        kind: 'error',
        text: coordinateError,
      });
    }

    setSaving(true);

    try {
      await saveMyAddress(profile.id, values);

      setMessage({
        kind: 'success',
        text: 'Delivery address saved.',
      });

      resetForm();
      await reload();
    } catch (saveError) {
      setMessage({
        kind: 'error',
        text: `Could not save the address. ${saveError.message}`,
      });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    try {
      await removeMyAddress(profile.id, deleteId);
      setDeleteId(null);

      setMessage({
        kind: 'success',
        text: 'Address removed.',
      });

      await reload();
    } catch (removeError) {
      setMessage({
        kind: 'error',
        text: `Could not remove the address. ${removeError.message}`,
      });
    }
  }

  async function makeDefault(id) {
    try {
      await setDefaultAddress(profile.id, id);
      await reload();

      setMessage({
        kind: 'success',
        text: 'Default address updated.',
      });
    } catch (defaultError) {
      setMessage({
        kind: 'error',
        text: `Could not update the default address. ${defaultError.message}`,
      });
    }
  }

  return (
    <main className="customer-addresses-page">
      <header className="addresses-page-header">
        <div>
          <p className="addresses-eyebrow">
            AGRIHUB · CUSTOMER CENTER
          </p>

          <h1>
            Delivery addresses<span>.</span>
          </h1>

          <p>
            Manage your delivery destinations and save multiple addresses
            for a smoother checkout experience.
          </p>
        </div>

        <div className="addresses-header-icon" aria-hidden="true">
          📍
        </div>
      </header>

      {message && (
        <div className="addresses-message">
          <Alert kind={message.kind}>{message.text}</Alert>
        </div>
      )}

      <div className="addresses-layout">
        <section className="addresses-form-section">
          <form
            className="addresses-form-card"
            onSubmit={submit}
          >
            <div className="addresses-section-heading">
              <div className="addresses-step-icon">
                {editing ? '✎' : '+'}
              </div>

              <div>
                <p className="addresses-eyebrow">
                  ADDRESS INFORMATION
                </p>
                <h2>
                  {editing ? 'Edit address' : 'Add a delivery address'}
                </h2>
              </div>
            </div>

            <div className="addresses-form-grid">
              <FormField
                id="label"
                label="Address label"
                as="select"
                value={values.label}
                onChange={(event) =>
                  setValues((old) => ({
                    ...old,
                    label: event.target.value,
                  }))
                }
              >
                <option>Home</option>
                <option>Work</option>
                <option>Other</option>
              </FormField>

              <FormField
                id="recipient_name"
                label="Recipient name"
                value={values.recipient_name}
                onChange={(event) =>
                  setValues((old) => ({
                    ...old,
                    recipient_name: event.target.value,
                  }))
                }
                required
              />

              <FormField
                id="phone"
                label="Contact number"
                type="tel"
                value={values.phone}
                onChange={(event) =>
                  setValues((old) => ({
                    ...old,
                    phone: event.target.value,
                  }))
                }
                required
              />

              <FormField
                id="province"
                label="Province"
                value={values.province}
                onChange={(event) =>
                  setValues((old) => ({
                    ...old,
                    province: event.target.value,
                  }))
                }
                required
              />

              <FormField
                id="city_municipality"
                label="City / Municipality"
                value={values.city_municipality}
                onChange={(event) =>
                  setValues((old) => ({
                    ...old,
                    city_municipality: event.target.value,
                  }))
                }
                required
              />

              <FormField
                id="barangay"
                label="Barangay"
                value={values.barangay}
                onChange={(event) =>
                  setValues((old) => ({
                    ...old,
                    barangay: event.target.value,
                  }))
                }
                required
              />
            </div>

            <FormField
              id="street_address"
              label="Street / Purok / Sitio / House no."
              value={values.street_address}
              onChange={(event) =>
                setValues((old) => ({
                  ...old,
                  street_address: event.target.value,
                }))
              }
              required
            />

            <div className="addresses-map-section">
              <div className="addresses-map-heading">
                <span>🗺️</span>
                <div>
                  <h3>Map location</h3>
                  <p>
                    GPS coordinates are optional. Set your location
                    to help with delivery.
                  </p>
                </div>
              </div>

              <MapLocationPicker
                latitude={values.latitude}
                longitude={values.longitude}
                onChange={(coords) =>
                  setValues((old) => ({
                    ...old,
                    ...coords,
                  }))
                }
              />
            </div>

            <label className="addresses-default-checkbox">
              <input
                type="checkbox"
                checked={values.is_default}
                onChange={(event) =>
                  setValues((old) => ({
                    ...old,
                    is_default: event.target.checked,
                  }))
                }
              />
              <span>
                <strong>Set as my default address</strong>
                <small>
                  Use this address as your preferred delivery destination.
                </small>
              </span>
            </label>

            <div className="addresses-form-actions">
              <button
                type="submit"
                className="addresses-save-button"
                disabled={saving}
              >
                {saving
                  ? 'Saving…'
                  : editing
                    ? 'Save address'
                    : '＋ Add address'}
              </button>

              {editing && (
                <button
                  type="button"
                  className="addresses-cancel-button"
                  onClick={resetForm}
                >
                  Cancel edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="addresses-saved-section">
          <div className="addresses-saved-heading">
            <div>
              <p className="addresses-eyebrow">
                YOUR LOCATIONS
              </p>
              <h2>Saved addresses</h2>
            </div>

            {data && (
              <span className="addresses-count">
                {data.length} SAVED
              </span>
            )}
          </div>

          {loading && !data && (
            <div className="addresses-state-card">
              <InlineLoader label="Loading saved addresses…" />
            </div>
          )}

          {error && (
            <Alert kind="error">{error}</Alert>
          )}

          {data?.length === 0 && (
            <div className="addresses-state-card">
              <EmptyState title="No saved addresses yet">
                Add an address using the form to prepare for checkout.
              </EmptyState>
            </div>
          )}

          {data?.length > 0 && (
            <div className="addresses-list">
              {data.map((address) => (
                <article
                  className={`saved-address-card${address.is_default ? ' is-default' : ''}`}
                  key={address.id}
                >
                  <div className="saved-address-top">
                    <div className="saved-address-label">
                      <span className="saved-address-icon">
                        {address.label === 'Work'
                          ? '🏢'
                          : address.label === 'Home'
                            ? '🏠'
                            : '📍'}
                      </span>

                      <div>
                        <h3>{address.label}</h3>
                        {address.is_default && (
                          <span className="saved-address-default">
                            ✓ DEFAULT ADDRESS
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="saved-address-date">
                      {formatDateTime(address.updated_at)}
                    </span>
                  </div>

                  <div className="saved-address-details">
                    <strong>{address.recipient_name}</strong>
                    <span>{address.phone}</span>
                    <p>
                      {address.street_address}, {address.barangay},{' '}
                      {address.city_municipality}, {address.province}
                    </p>
                  </div>

                  <div className="saved-address-actions">
                    <button
                      type="button"
                      className="address-action-button"
                      onClick={() => startEdit(address)}
                    >
                      ✎ Edit
                    </button>

                    {!address.is_default && (
                      <button
                        type="button"
                        className="address-action-button"
                        onClick={() => makeDefault(address.id)}
                      >
                        ★ Make default
                      </button>
                    )}

                    <button
                      type="button"
                      className="address-action-button address-remove-button"
                      onClick={() => setDeleteId(address.id)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <footer className="addresses-footer">
        <span>🌾</span>
        Accurate delivery information helps support local farmers.
      </footer>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Remove this address?"
        confirmLabel="Remove address"
        danger
        onConfirm={remove}
        onCancel={() => setDeleteId(null)}
      >
        <p>
          This address will no longer be available at checkout.
        </p>
      </ConfirmDialog>
    </main>
  );
}
