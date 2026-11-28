import { useEffect } from 'react';
import { Circle, MapContainer, Marker, TileLayer, Tooltip, ZoomControl, useMap } from 'react-leaflet';
import { MarkerClusterLayer } from './MarkerClusterLayer';
import { userLocationIcon } from './mapIcons';
import { useChartTheme } from '../../hooks/useChartTheme';
import 'leaflet/dist/leaflet.css';
import './map.css';

function Recenter({ center, radiusKm }) {
  const map = useMap();
  useEffect(() => {
    if (!center) return;
    const zoom = !radiusKm ? 11 : radiusKm <= 5 ? 13 : radiusKm <= 10 ? 12 : radiusKm <= 25 ? 11 : 10;
    map.flyTo([center.lat, center.lng], zoom, { duration: 0.8 });
  }, [center?.lat, center?.lng, radiusKm, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Leaflet measures its container once – re-measure when it resizes (avoids grey gaps). */
function ResizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

/**
 * Interactive tubewell map (Leaflet + OpenStreetMap, no API key needed).
 * @param center     { lat, lng, label?, source? } – the farmer's reference point (optional)
 * @param radiusKm   draws a search-radius circle when set
 * @param tubewells  [{ id, name, lat, lng, status, pricePerHour, distanceKm? }]
 */
export function TubewellMap({ center, radiusKm, tubewells, selectedId, onSelect, height = 420 }) {
  const { colors } = useChartTheme();
  const start = center ?? tubewells.find((t) => t.lat != null) ?? { lat: 31.4187, lng: 73.0791 };

  return (
    <div className="tubewell-map" style={{ height }}>
      <MapContainer center={[start.lat, start.lng]} zoom={11} zoomControl={false} className="service-map" worldCopyJump>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        <ZoomControl position="bottomright" />
        <ResizeWatcher />
        <Recenter center={center} radiusKm={radiusKm} />
        {center && radiusKm ? (
          <Circle center={[center.lat, center.lng]} radius={radiusKm * 1000} pathOptions={{ color: colors.primary, weight: 1.5, dashArray: '6 6', fillColor: colors.primary, fillOpacity: 0.04 }} interactive={false} />
        ) : null}
        {center && (
          <Marker position={[center.lat, center.lng]} icon={userLocationIcon(center.source)} zIndexOffset={2000} keyboard={false}>
            <Tooltip direction="top" offset={[0, -12]} className="map-tooltip">
              <strong>{center.source === 'gps' ? 'You are here' : center.label || 'Your farm'}</strong>
            </Tooltip>
          </Marker>
        )}
        <MarkerClusterLayer tubewells={tubewells} selectedId={selectedId} onSelect={onSelect} />
      </MapContainer>
    </div>
  );
}
