
import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';

import 'leaflet/dist/leaflet.css';
import './map-location-picker.css';

import FormField from './FormField.jsx';

const PHILIPPINES_CENTER = [12.8797, 121.774];

const markerSvg = encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="44" height="54" viewBox="0 0 44 54">
    <defs>
      <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000000" flood-opacity=".4"/>
      </filter>
    </defs>
    <path d="M22 2C10.4 2 1 11.4 1 23c0 15 21 30 21 30s21-15 21-30C43 11.4 33.6 2 22 2Z"
      fill="#bd263f" stroke="#fff0f2" stroke-width="2" filter="url(#shadow)"/>
    <circle cx="22" cy="22" r="13" fill="#fff4f4"/>
    <path d="M22 30V19m0 4c-5 0-8-3-8-7 5 0 8 3 8 7Zm0-3c0-5 3-8 8-8 0 5-3 8-8 8Z"
      fill="none" stroke="#9e2037" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
`);

const locationIcon = L.icon({
  iconUrl: `data:image/svg+xml;charset=UTF-8,${markerSvg}`,
  iconSize: [44, 54],
  iconAnchor: [22, 53],
});

function getCoordinates(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);

  if (
    latitude === '' ||
    longitude === '' ||
    latitude == null ||
    longitude == null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  ) {
    return null;
  }

  return [lat, lon];
}

function getFeatureLabel(feature) {
  const p = feature.properties || {};

  const parts = [
    p.name,
    p.street,
    p.district,
    p.city,
    p.county,
    p.state,
    p.postcode,
    p.country,
  ].filter(Boolean);

  return [...new Set(parts)].join(', ') || 'Unnamed location';
}

function getFeatureDescription(feature) {
  const p = feature.properties || {};

  return [
    p.type,
    p.city,
    p.state,
    p.country,
  ]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)
    .join(' · ');
}

async function fetchLocationSuggestions(query, bias, signal) {
  const params = new URLSearchParams({
    q: query,
    limit: '5',
    lang: 'en',
    countrycode: 'PH',
    dedupe: '1',
  });

  if (bias) {
    params.set('lat', String(bias[0]));
    params.set('lon', String(bias[1]));
    params.set('zoom', '12');
  }

  const response = await fetch(
    `https://photon.komoot.io/api/?${params}`,
    {
      headers: { Accept: 'application/json' },
      signal,
    },
  );

  if (!response.ok) {
    throw new Error('Location search is temporarily unavailable.');
  }

  const data = await response.json();

  return (data.features || []).filter((feature) => {
    const country = feature.properties?.country;
    return !country || country.toLowerCase() === 'philippines';
  });
}

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function MapViewport({ coordinates }) {
  const map = useMap();

  useEffect(() => {
    if (coordinates) {
      map.flyTo(coordinates, 16, {
        animate: true,
        duration: 1.2,
      });
    }
  }, [map, coordinates]);

  return null;
}

export default function MapLocationPicker({
  latitude,
  longitude,
  onChange,
}) {
  const [geoError, setGeoError] = useState('');
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  const coordinates = useMemo(
    () => getCoordinates(latitude, longitude),
    [latitude, longitude],
  );

  // Suggestions are only shown while the search box is open and has at least 3 characters.
  const suggestionsActive = showSuggestions && search.trim().length >= 3;
  const visibleSuggestions = suggestionsActive ? suggestions : [];
  const visibleSuggestionsLoading = suggestionsActive && suggestionsLoading;

  const initialCenter = coordinates || PHILIPPINES_CENTER;
  const bias = coordinates || PHILIPPINES_CENTER;

  useEffect(() => {
    const query = search.trim();

    // Nothing to look up. The list is hidden by "suggestionsActive" below,
    // so no state has to be changed inside this effect.
    if (!showSuggestions || query.length < 3) {
      return undefined;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      setSearchError('');

      try {
        const results = await fetchLocationSuggestions(
          query,
          bias,
          controller.signal,
        );

        setSuggestions(results);
      } catch (error) {
        if (error.name !== 'AbortError') {
          setSuggestions([]);
          setSearchError(
            'Address suggestions are temporarily unavailable. You can still try Search.',
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setSuggestionsLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, showSuggestions, bias]);

  function updateCoordinates(lat, lon) {
    onChange({
      latitude: Number(lat).toFixed(6),
      longitude: Number(lon).toFixed(6),
    });
  }

  function selectLocation(feature) {
    const [lon, lat] = feature.geometry.coordinates;

    if (
      !Number.isFinite(Number(lat)) ||
      !Number.isFinite(Number(lon))
    ) {
      setSearchError('This location has invalid coordinates.');
      return;
    }

    const label = getFeatureLabel(feature);

    setSelectedLocation(label);
    setSearch(label);
    setShowSuggestions(false);
    setSuggestions([]);
    setSearchError('');
    setGeoError('');

    updateCoordinates(Number(lat), Number(lon));
  }

  async function searchLocation() {
    const query = search.trim();

    if (!query || searching) {
      if (!query) {
        setSearchError('Please enter a location to search.');
      }
      return;
    }

    if (visibleSuggestions.length > 0) {
      selectLocation(visibleSuggestions[0]);
      return;
    }

    setSearching(true);
    setSearchError('');

    try {
      const results = await fetchLocationSuggestions(query, bias);

      if (!results.length) {
        throw new Error(
          'No matching location found. Try a nearby barangay, city, or municipality.',
        );
      }

      selectLocation(results[0]);
    } catch (error) {
      setSearchError(
        error.message || 'Could not search for this location.',
      );
    } finally {
      setSearching(false);
    }
  }

  function useCurrentLocation() {
    setGeoError('');
    setSearchError('');
    setShowSuggestions(false);
    setSuggestions([]);
    setSelectedLocation('Current GPS location');

    if (!navigator.geolocation) {
      setSelectedLocation('');
      setGeoError('Your browser does not support location services.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateCoordinates(
          position.coords.latitude,
          position.coords.longitude,
        );
      },
      () => {
        setSelectedLocation('');
        setGeoError(
          'Unable to access your location. Please allow location permission or search for your address.',
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  }

  function handleManualMapPick(lat, lon) {
    setSelectedLocation('Manually selected map location');
    setShowSuggestions(false);
    setSuggestions([]);
    updateCoordinates(lat, lon);
  }

  return (
    <section className="agri-map-picker" aria-label="Delivery map location">
      <div className="agri-map-heading">
        <div>
          <span className="agri-map-eyebrow">DELIVERY LOCATION</span>
          <h3>Choose your map location</h3>
          <p>
            Search for your address and select a suggestion.
            The map will automatically place your pin.
          </p>
        </div>

        <button
          type="button"
          className="agri-map-current-button"
          onClick={useCurrentLocation}
          disabled={searching}
        >
          <span aria-hidden="true">⌖</span>
          Use my location
        </button>
      </div>

      <div className="agri-map-search-wrap">
        <div className="agri-map-search">
          <span aria-hidden="true">⌕</span>

          <input
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setShowSuggestions(true);
              setSuggestions([]);
              setSelectedLocation('');
              setSearchError('');
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                searchLocation();
              }

              if (event.key === 'Escape') {
                setShowSuggestions(false);
              }
            }}
            placeholder="Search barangay, street, city..."
            aria-label="Search delivery location"
            aria-expanded={visibleSuggestions.length > 0}
            autoComplete="off"
          />

          <button
            type="button"
            onClick={searchLocation}
            disabled={searching || visibleSuggestionsLoading}
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </div>

        {suggestionsActive && (
          <div className="agri-map-suggestions" role="listbox">
            {visibleSuggestionsLoading && (
              <div className="agri-map-suggestion-status">
                Finding matching locations...
              </div>
            )}

            {!visibleSuggestionsLoading && visibleSuggestions.length === 0 && !searchError && (
              <div className="agri-map-suggestion-status">
                No suggestions yet. Try adding a barangay or city.
              </div>
            )}

            {!visibleSuggestionsLoading && visibleSuggestions.map((feature, index) => (
              <button
                type="button"
                className="agri-map-suggestion"
                key={`${feature.properties?.osm_type || 'place'}-${feature.properties?.osm_id || index}`}
                role="option"
                aria-selected="false"
                onClick={() => selectLocation(feature)}
              >
                <span className="agri-map-suggestion-icon" aria-hidden="true">
                  <span>⌖</span>
                </span>

                <span className="agri-map-suggestion-text">
                  <strong>{getFeatureLabel(feature)}</strong>
                  <small>{getFeatureDescription(feature)}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {searchError && (
        <p className="agri-map-error" role="alert">
          {searchError}
        </p>
      )}

      {geoError && (
        <p className="agri-map-error" role="alert">
          {geoError}
        </p>
      )}

      <div className="agri-map-frame">
        <MapContainer
          center={initialCenter}
          zoom={coordinates ? 15 : 6}
          scrollWheelZoom
          className="agri-leaflet-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onPick={handleManualMapPick} />
          <MapViewport coordinates={coordinates} />

          {coordinates && (
            <Marker
              position={coordinates}
              icon={locationIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const position = event.target.getLatLng();

                  setSelectedLocation('Manually adjusted map location');
                  updateCoordinates(position.lat, position.lng);
                },
              }}
            />
          )}
        </MapContainer>

        <div className="agri-map-hint">
          Search an address to place your pin automatically, or drag
          the pin to adjust its position.
        </div>
      </div>

      <div className="agri-map-coordinates">
        <div className="agri-map-coordinate-heading">
          <div>
            <span className="agri-map-eyebrow">GPS COORDINATES</span>
            <strong>Selected position</strong>
          </div>

          {coordinates && (
            <span className="agri-map-selected">
              Location selected
            </span>
          )}
        </div>

        <div className="agri-map-coordinate-grid">
          <FormField
            id="latitude"
            label="Latitude"
            inputMode="decimal"
            value={latitude}
            onChange={(event) => {
              setSelectedLocation('Manually entered coordinates');
              onChange({
                latitude: event.target.value,
                longitude,
              });
            }}
            placeholder="e.g. 7.1907"
          />

          <FormField
            id="longitude"
            label="Longitude"
            inputMode="decimal"
            value={longitude}
            onChange={(event) => {
              setSelectedLocation('Manually entered coordinates');
              onChange({
                latitude,
                longitude: event.target.value,
              });
            }}
            placeholder="e.g. 125.4553"
          />
        </div>
      </div>

      {coordinates && (
        <div className="agri-map-confirmation">
          <div className="agri-map-confirmation-icon">✓</div>

          <div className="agri-map-confirmation-content">
            <strong>Delivery location selected</strong>
            <p>
              {selectedLocation || 'Selected map coordinates'}
            </p>
            <small>
              {coordinates[0].toFixed(6)}, {coordinates[1].toFixed(6)}
            </small>
          </div>
        </div>
      )}

      {coordinates && (
        <a
          className="agri-map-external-link"
          href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
          target="_blank"
          rel="noreferrer"
        >
          Open selected location in OpenStreetMap ↗
        </a>
      )}

      <p className="agri-map-disclaimer">
        GPS coordinates are optional. You can still save your delivery
        address without selecting a map location.
      </p>
    </section>
  );
}
