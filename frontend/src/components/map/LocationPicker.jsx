import { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { LoaderCircle, LocateFixed, MapPin } from 'lucide-react';
import { useGeolocation } from '../../hooks/useGeolocation';
import { DEFAULT_LOCATION } from '../../utils/constants';
import 'leaflet/dist/leaflet.css';
import './map.css';

const pinIcon = L.divIcon({
  className: 'map-pin-wrap',
  html: '<div class="map-pin" style="--pin-color: var(--color-primary)"><span class="map-pin__icon">●</span></div>',
  iconSize: [36, 44],
  iconAnchor: [18, 44],
});

function ClickToPick({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

/** Moves the map when the outside "center" (e.g. chosen district) or the value changes. */
function FollowCenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView([center.lat, center.lng], Math.max(map.getZoom(), 12));
  }, [center?.lat, center?.lng, map]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

const round = (n) => Math.round(n * 100000) / 100000;

/**
 * Small map for choosing a location (farm, tubewell).
 * Click the map or drag the pin; "Use my location" asks for GPS only when pressed.
 *
 * @param value     { lat, lng } or null
 * @param onChange  receives { lat, lng }
 * @param center    where to look when there is no value yet (e.g. selected district)
 */
export function LocationPicker({ value, onChange, center, height = 260, invalid = false }) {
  const geo = useGeolocation();
  const [view, setView] = useState(value ?? center ?? DEFAULT_LOCATION);

  useEffect(() => {
    if (geo.status === 'granted' && geo.position) {
      const point = { lat: round(geo.position.lat), lng: round(geo.position.lng) };
      onChange(point);
      setView(point);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.status, geo.position]);

  // Follow the district choice until the user picks a point.
  useEffect(() => {
    if (!value && center) setView(center);
  }, [center, value]);

  const pick = (point) => onChange({ lat: round(point.lat), lng: round(point.lng) });

  return (
    <div className={`location-picker ${invalid ? 'location-picker--invalid' : ''}`}>
      <div className="location-picker__map" style={{ height }}>
        <MapContainer center={[view.lat, view.lng]} zoom={12} className="service-map" scrollWheelZoom={false}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ClickToPick onPick={pick} />
          <FollowCenter center={view} />
          {value && <Marker position={[value.lat, value.lng]} icon={pinIcon} draggable eventHandlers={{ dragend: (e) => pick(e.target.getLatLng()) }} />}
        </MapContainer>
      </div>
      <div className="location-picker__bar">
        <span className="location-picker__coords">
          <MapPin size={14} aria-hidden="true" />
          {value ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : 'Click the map to drop a pin, or use GPS.'}
        </span>
        <button type="button" className="btn btn--secondary btn--sm" onClick={geo.request} disabled={geo.status === 'locating'}>
          {geo.status === 'locating' ? <LoaderCircle size={14} className="spin" aria-hidden="true" /> : <LocateFixed size={14} aria-hidden="true" />}
          Use my location
        </button>
      </div>
      {geo.error && <p className="field__hint">{geo.error}</p>}
    </div>
  );
}
