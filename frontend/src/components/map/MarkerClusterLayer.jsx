import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import { clusterIcon, escapeHtml, tubewellIcon } from './mapIcons';
import { formatDistance } from '../../utils/geo';
import { formatPKR } from '../../utils/format';

/**
 * Adds tubewell markers to the map, grouped into clusters when they overlap.
 * React-Leaflet has no cluster component, so this uses the Leaflet plugin directly:
 * markers are rebuilt when the list changes; only icons are swapped when the selection changes.
 */
export function MarkerClusterLayer({ tubewells, selectedId, onSelect }) {
  const map = useMap();
  const groupRef = useRef(null);
  const markersRef = useRef(new Map());
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const group = new MarkerClusterGroup({ showCoverageOnHover: false, spiderfyOnMaxZoom: true, maxClusterRadius: 48, iconCreateFunction: clusterIcon });
    map.addLayer(group);
    groupRef.current = group;
    return () => {
      map.removeLayer(group);
      groupRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    group.clearLayers();
    markersRef.current.clear();
    const markers = tubewells
      .filter((t) => t.lat != null && t.lng != null)
      .map((t) => {
        const marker = L.marker([t.lat, t.lng], { icon: tubewellIcon(t.status), title: t.name, alt: t.name, riseOnHover: true, keyboard: true });
        marker.options.status = t.status; // read by clusterIcon()
        marker.tubewell = t;
        const second = [`${formatPKR(t.pricePerHour)}/h`, t.status, t.distanceKm != null ? formatDistance(t.distanceKm) : null].filter(Boolean).join(' · ');
        marker.bindTooltip(`<strong>${escapeHtml(t.name)}</strong><br/><span>${escapeHtml(second)}</span>`, { direction: 'top', className: 'map-tooltip' });
        marker.on('click', () => onSelectRef.current?.(t.id));
        markersRef.current.set(t.id, marker);
        return marker;
      });
    group.addLayers(markers);
  }, [tubewells]);

  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      marker.setIcon(tubewellIcon(marker.tubewell.status, { selected: id === selectedId }));
      marker.setZIndexOffset(id === selectedId ? 1000 : 0);
    });
  }, [selectedId, tubewells]);

  useEffect(() => {
    const selected = markersRef.current.get(selectedId);
    if (selected && groupRef.current) groupRef.current.zoomToShowLayer(selected, () => map.panTo(selected.getLatLng(), { animate: true }));
  }, [selectedId, map]);

  return null;
}
