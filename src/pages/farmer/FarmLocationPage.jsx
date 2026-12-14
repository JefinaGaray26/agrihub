
import { useEffect, useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import Alert from '../../components/Alert.jsx';
import FormField from '../../components/FormField.jsx';
import InlineLoader from '../../components/InlineLoader.jsx';
import MapLocationPicker from '../../components/MapLocationPicker.jsx';
import PageHero from '../../components/PageHero.jsx';
import {
  getFarmerLocation,
  saveFarmerLocation,
} from '../../lib/orderData.js';
import { validateCoordinatePair } from '../../lib/orderRules.js';

const EMPTY = {
  province: '',
  city_municipality: '',
  barangay: '',
  street_address: '',
  latitude: '',
  longitude: '',
};

export default function FarmLocationPage() {
  const { profile } = useAuth();

  const [values, setValues] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;

    getFarmerLocation(profile.id)
      .then((location) => {
        if (active && location) {
          setValues({
            ...location,
            latitude: location.latitude ?? '',
            longitude: location.longitude ?? '',
          });
        }
      })
      .catch((error) => {
        if (active) {
          setMessage({
            kind: 'error',
            text: `Could not load farm location. ${error.message}`,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile.id]);

  async function submit(event) {
    event.preventDefault();
    setMessage(null);

    const coordinateError = validateCoordinatePair(
      values.latitude,
      values.longitude,
    );

    if (coordinateError) {
      setMessage({ kind: 'error', text: coordinateError });
      return;
    }

    setSaving(true);

    try {
      await saveFarmerLocation(profile.id, values);
      setMessage({
        kind: 'success',
        text: 'Farm location saved successfully.',
      });
    } catch (error) {
      setMessage({
        kind: 'error',
        text: `Could not save farm location. ${error.message}`,
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <InlineLoader label="Loading farm location…" />;
  }

  return (
    <main className="stack-lg farm-location-page">
      <PageHero
        eyebrow="AGRIHUB · FARMER CENTER"
        title="Farm Location"
        description="Set your farm's address and map coordinates to help administrators configure delivery coverage and shipping rates."
        image="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85"
        imageAlt="Aerial view of green agricultural farmland"
      />

      {message && (
        <Alert kind={message.kind}>{message.text}</Alert>
      )}

      <form className="farm-location-form" onSubmit={submit}>
        <section className="farm-location-section">
          <div className="farm-location-section-heading">
            <div className="farm-location-section-icon">01</div>
            <div>
              <h2>Address Information</h2>
              <p>Enter the complete address of your farm.</p>
            </div>
          </div>

          <div className="form-grid-two farm-location-fields">
            <FormField
              id="farm-province"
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
              id="farm-city"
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
              id="farm-barangay"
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

            <FormField
              id="farm-street"
              label="Street / Purok / Sitio"
              value={values.street_address}
              onChange={(event) =>
                setValues((old) => ({
                  ...old,
                  street_address: event.target.value,
                }))
              }
              required
            />
          </div>
        </section>

        <section className="farm-location-section">
          <div className="farm-location-section-heading">
            <div className="farm-location-section-icon">02</div>
            <div>
              <h2>Map Location</h2>
              <p>
                Select your farm's location on the map for more accurate
                location coordinates.
              </p>
            </div>
          </div>

          <div className="farm-location-map-container">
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
        </section>

        <footer className="farm-location-footer">
          <div>
            <strong>Review your location details</strong>
            <p>Make sure your address and map pin are correct before saving.</p>
          </div>

          <button
            className="btn btn-primary farm-location-save"
            type="submit"
            disabled={saving}
          >
            {saving ? 'Saving location…' : 'Save Farm Location'}
          </button>
        </footer>
      </form>
    </main>
  );
}
