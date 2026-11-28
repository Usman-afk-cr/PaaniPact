import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Circle, MapContainer, Marker, TileLayer, Tooltip, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import { MarkerClusterLayer } from './MarkerClusterLayer';
import { userLocationIcon } from './mapIcons';
import { useChartTheme } from '../../hooks/useChartTheme';
import 'leaflet/dist/leaflet.css';
import './map.css';

function RecenterOnChange({ center, radiusKm }) {
  const map = useMap();
  useEffect(() => {
    const zoom = radiusKm <= 5 ? 13 : radiusKm <= 10 ? 12 : radiusKm <= 25 ? 11 : 10;
    map.flyTo([center.lat, center.lng], zoom, { duration: 0.8 });
  }, [center.lat, center.lng, radiusKm, map]);
  return null;
}

/** Leaflet measures its container once – re-measure when it resizes (avoids grey gaps). */
export function ResizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function PickLocation({ enabled, onPick }) {
  const map = useMapEvents({
    click(event) {
      if (enabled) onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  useEffect(() => {
    map.getContainer().style.cursor = enabled ? 'crosshair' : '';
  }, [enabled, map]);
  return null;
}

/**
 * Reusable interactive map (Leaflet + OpenStreetMap, no API key needed).
 * The map itself is always left-to-right; surrounding UI follows the language direction.
 */
export function ServiceMap({ center, providers, selectedId, onSelect, radiusKm, pickMode, onPick, onMapReady }) {
  const { t } = useTranslation();
  const { colors } = useChartTheme();

  return (
    <MapContainer center={[center.lat, center.lng]} zoom={12} zoomControl={false} className="service-map" ref={onMapReady} worldCopyJump>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <ZoomControl position="bottomright" />
      <ResizeWatcher />
      <RecenterOnChange center={center} radiusKm={radiusKm} />
      <PickLocation enabled={pickMode} onPick={onPick} />

      <Circle
        center={[center.lat, center.lng]}
        radius={radiusKm * 1000}
        pathOptions={{ color: colors.primary, weight: 1.5, dashArray: '6 6', fillColor: colors.primary, fillOpacity: 0.04 }}
        interactive={false}
      />
      <Marker position={[center.lat, center.lng]} icon={userLocationIcon(center.source)} zIndexOffset={2000} keyboard={false}>
        <Tooltip direction="top" offset={[0, -12]} className="map-tooltip">
          <strong>{center.source === 'gps' ? t('nearby.youAreHere') : center.label}</strong>
          <br />
          <span>{t('nearby.onlyVisibleToYou')}</span>
        </Tooltip>
      </Marker>

      <MarkerClusterLayer providers={providers} selectedId={selectedId} onSelect={onSelect} />
    </MapContainer>
  );
}
